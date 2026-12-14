/**
 * eprj3 工程读取：把 .eprj3 文件夹工程解析成页面与工具共用的 PcbProjectModel 片段。
 *
 * 只读，不修改原生工程。坐标原始单位是 PCB 的 mil 与原理图的 10 mil，且 y 轴向上；
 * 输出统一为毫米、y 轴向下（与 KiCad 解析结果同一套页面坐标）。未知记录计入 warnings。
 */
import fs from 'node:fs'
import path from 'node:path'
import { readContainer, splitDocs, parsePath, num, text, MIL_MM, SCH_UNIT_MM } from './records.js'

const MAX_FILE_BYTES = 32 * 1024 * 1024
const MAX_DIR_DEPTH = 6
const MAX_DIR_ENTRIES = 2000
const SKIP_DIRS = new Set(['node_modules', '.git'])
const MAX_WARNINGS = 40

const LAYER_NAME = new Map([
  [1, 'F.Cu'], [2, 'B.Cu'], [3, 'F.SilkS'], [4, 'B.SilkS'],
  [5, 'F.Mask'], [6, 'B.Mask'], [7, 'F.Paste'], [8, 'B.Paste'],
  [9, 'F.Fab'], [10, 'B.Fab'], [11, 'Edge.Cuts'], [12, 'Multi'],
  [47, 'Hole'], [48, 'Cmts.User'], [49, 'Dwgs.User'], [56, 'Drill'],
])

function warn(list, message) {
  const value = String(message).slice(0, 200)
  if (list.length < MAX_WARNINGS && !list.includes(value)) list.push(value)
}

function layerNameOf(id) {
  if (LAYER_NAME.has(id)) return LAYER_NAME.get(id)
  if (id >= 15 && id <= 46) return 'In' + (id - 14) + '.Cu'
  return 'other:' + id
}

function isCopperId(id) {
  return id === 1 || id === 2 || (id >= 15 && id <= 46)
}

function round4(value) {
  return Math.round(value * 10000) / 10000
}

/** y 轴向上 → 向下的页面坐标。 */
function flipY(items, maxY) {
  for (const item of items) {
    if (typeof item.y === 'number') item.y = round4(maxY - item.y)
    if (typeof item.y1 === 'number') item.y1 = round4(maxY - item.y1)
    if (typeof item.y2 === 'number') item.y2 = round4(maxY - item.y2)
    if (typeof item.cy === 'number') item.cy = round4(maxY - item.cy)
    if (Array.isArray(item.points)) item.points = item.points.map(([x, y]) => [round4(x), round4(maxY - y)])
    if (typeof item.angle === 'number' && item.angle) item.angle = round4((360 - (item.angle % 360)) % 360)
  }
}

function rotatePoint(x, y, degrees) {
  const radians = (degrees * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return [x * cos - y * sin, x * sin + y * cos]
}

function readMetaTitle(doc) {
  const meta = doc.records.find((record) => record.type === 'META')
  return meta ? text(meta.body.title) : ''
}

/** 读取 .eprj3 索引文件，返回工程名与 sch/pcb 目录。 */
export function readIndex(indexFile) {
  let parsed
  try {
    parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8').replace(/^\uFEFF/, ''))
  } catch (error) {
    throw new Error('无法解析 .eprj3 索引文件：' + (error && error.message ? error.message : String(error)))
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('.eprj3 索引文件不是 JSON 对象。')
  const profile = parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : {}
  const schematics = []
  for (const value of Object.values(profile.schematics || {})) {
    if (!value || typeof value !== 'object') continue
    const name = text(value.name) || text(value.uuid)
    if (name) schematics.push({ uuid: text(value.uuid), name })
  }
  const boards = []
  for (const value of Object.values(profile.boards || {})) {
    if (value && typeof value === 'object') boards.push({ uuid: text(value.uuid), title: text(value.title) })
  }
  return {
    name: text(parsed.name) || path.basename(indexFile, '.eprj3'),
    title: text(parsed.content) || text(parsed.name) || path.basename(indexFile, '.eprj3'),
    format: text(parsed.format),
    schematics,
    boards,
  }
}

/** 目录扫描：返回工作区里的 .eprj3 工程（索引文件存在即可）。 */
export function findEprj3Projects(workspacePath) {
  const root = path.resolve(String(workspacePath || ''))
  let rootStat
  try {
    rootStat = fs.statSync(root)
  } catch {
    return []
  }
  if (!rootStat.isDirectory()) return []
  const found = []
  const pending = [{ dir: root, depth: 0 }]
  while (pending.length) {
    const current = pending.pop()
    let entries
    try {
      entries = fs.readdirSync(current.dir, { withFileTypes: true })
    } catch {
      continue
    }
    entries.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    for (const entry of entries.slice(0, MAX_DIR_ENTRIES)) {
      const full = path.join(current.dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name) || current.depth >= MAX_DIR_DEPTH) continue
        pending.push({ dir: full, depth: current.depth + 1 })
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.eprj3')) {
        found.push({ name: path.basename(entry.name, path.extname(entry.name)), dir: current.dir, indexFile: full })
      }
    }
  }
  found.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
  return found
}

/**
 * 把传入路径解析成 eprj3 工程：支持索引文件、工程目录、工程内的 .esch2/.epcb2。
 * 解析不到返回 null（由调用方决定报错文案）。
 */
export function resolveEprj3Target(absolute) {
  let stat
  try {
    stat = fs.statSync(absolute)
  } catch {
    return null
  }
  if (stat.isFile() && absolute.toLowerCase().endsWith('.eprj3')) {
    return { indexFile: absolute, dir: path.dirname(absolute), name: path.basename(absolute, '.eprj3') }
  }
  if (stat.isDirectory()) {
    const files = (() => {
      try {
        return fs.readdirSync(absolute).filter((file) => file.toLowerCase().endsWith('.eprj3'))
      } catch {
        return []
      }
    })()
    if (!files.length) return null
    const indexFile = path.join(absolute, files[0])
    return { indexFile, dir: absolute, name: path.basename(files[0], '.eprj3') }
  }
  if (stat.isFile() && /\.(esch2|epcb2|epan2)$/i.test(absolute)) {
    let dir = path.dirname(absolute)
    for (let depth = 0; depth < 4; depth += 1) {
      try {
        const files = fs.readdirSync(dir).filter((file) => file.toLowerCase().endsWith('.eprj3'))
        if (files.length) return { indexFile: path.join(dir, files[0]), dir, name: path.basename(files[0], '.eprj3') }
      } catch {
        return null
      }
      const parent = path.dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  }
  return null
}

function parseFootprintDoc(doc) {
  const pads = []
  const polys = []
  const title = readMetaTitle(doc)
  for (const record of doc.records) {
    if (record.type === 'PAD') {
      const body = record.body
      const pad = body.defaultPad && typeof body.defaultPad === 'object' ? body.defaultPad : {}
      const hole = body.hole && typeof body.hole === 'object' ? body.hole : null
      pads.push({
        number: text(body.num),
        x: num(body.centerX),
        y: num(body.centerY),
        width: num(pad.width),
        height: num(pad.height),
        padType: text(pad.padType) || 'RECT',
        radius: num(pad.radius),
        layerId: num(body.layerId, 1),
        drill: hole ? num(hole.diameter ?? hole.size ?? hole.holeDiameter) : 0,
        plated: body.plated !== false,
        angle: num(body.padAngle),
      })
      continue
    }
    if (record.type === 'POLY') {
      const points = parsePath(record.body.path)
      if (points.length > 1) polys.push({ layerId: num(record.body.layerId, 48), width: num(record.body.width, 0), points })
    }
  }
  return { title, pads, polys }
}

function parsePcbBoard(indexInfo, epcbFile, warnings) {
  const stat = fs.statSync(epcbFile)
  if (stat.size > MAX_FILE_BYTES) throw new Error('PCB 源文件超过 ' + (MAX_FILE_BYTES / 1024 / 1024) + ' MB：' + path.basename(epcbFile))
  const { records, dropped } = readContainer(epcbFile)
  if (dropped) warn(warnings, 'PCB 文件有 ' + dropped + ' 行无法解析，已跳过。')
  const docs = splitDocs(records)
  const main = docs.find((doc) => doc.type === 'PCB') || docs[docs.length - 1]
  if (!main) throw new Error('PCB 文件里没有 PCB 文档：' + path.basename(epcbFile))

  const footprintDocs = new Map()
  const symbolDocs = new Map()
  for (const doc of docs) {
    if (doc.type === 'FOOTPRINT') footprintDocs.set(doc.uuid, parseFootprintDoc(doc))
    else if (doc.type === 'SYMBOL') symbolDocs.set(doc.uuid, doc)
  }

  const layers = []
  for (const record of main.records) {
    if (record.type !== 'LAYER') continue
    const id = typeof record.head.id === 'string' ? record.head.id : ''
    const match = /\["LAYER",(\d+)\]/.exec(id)
    const layerId = match ? Number(match[1]) : 0
    const kind = text(record.body.layerType)
    layers.push({ id: layerId, name: layerNameOf(layerId), title: text(record.body.layerName), kind: kind.toLowerCase() })
  }

  const outline = []
  for (const record of main.records) {
    if (record.type !== 'POLY') continue
    if (num(record.body.layerId) !== 11) continue
    const points = parsePath(record.body.path)
    for (const point of points) outline.push(point)
  }
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const track = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  for (const [x, y] of outline) track(x, y)

  const padNets = new Map()
  for (const record of main.records) {
    if (record.type !== 'PAD_NET') continue
    try {
      const key = JSON.parse(record.head.id)
      if (Array.isArray(key) && key.length >= 3) padNets.set(String(key[1]) + '\u0000' + String(key[2]), text(record.body.padNet))
    } catch {
      continue
    }
  }

  const items = []
  const footprints = []
  const pins = []
  const padNetsSeen = new Map()
  const trackNetsSeen = new Map()
  let padCount = 0
  let segmentCount = 0
  let viaCount = 0
  let trackLengthMm = 0

  try {
    for (const record of main.records) {
      if (record.type !== 'COMPONENT') continue
      const body = record.body
      const compId = text(record.head.id)
      let deviceName = ''
      try {
        const info = JSON.parse(text(body.attrs && body.attrs.DeviceName) || '{}')
        deviceName = text(info.name)
      } catch {
        deviceName = ''
      }
      const attrs = new Map()
      for (const attr of main.records) {
        if (attr.type !== 'ATTR' || text(attr.body.parentId) !== compId) continue
        attrs.set(text(attr.body.key), attr.body.value)
      }
      const ref = text(attrs.get('Designator'))
      const footprintUuid = text(attrs.get('Footprint'))
      const footprint = footprintDocs.get(footprintUuid) || null
      const angle = num(body.angle)
      const layerId = num(body.layerId, 1)
      const cx = num(body.x)
      const cy = num(body.y)
      track(cx, cy)
      const footprintName = footprint ? footprint.title : deviceName
      if (ref) footprints.push({ ref, value: text(attrs.get('Name')) || deviceName, libId: footprintName, x: round4(cx * MIL_MM), y: round4(cy * MIL_MM), angle, layer: layerId === 2 ? 'B.Cu' : 'F.Cu' })
      if (footprint) {
        for (const pad of footprint.pads) {
          const [offsetX, offsetY] = rotatePoint(pad.x, pad.y, angle)
          const px = cx + offsetX
          const py = cy + offsetY
          track(px, py)
          padCount += 1
          const net = padNets.get(compId + '\u0000' + pad.number) || ''
          if (net) {
            padNetsSeen.set(net, (padNetsSeen.get(net) || 0) + 1)
            if (ref) pins.push({ ref, pin: pad.number, net, x: round4(px * MIL_MM), y: round4(py * MIL_MM), layer: layerId === 2 ? 'B.Cu' : 'F.Cu', drill: round4(pad.drill * MIL_MM) })
          }
          const through = pad.layerId === 12 || pad.drill > 0
          const shape = pad.padType === 'ELLIPSE' ? (Math.abs(pad.width - pad.height) < 0.01 ? 'circle' : 'oval') : pad.padType === 'ROUND' ? 'circle' : 'rect'
          items.push({
            t: 'pad',
            layer: through ? 'F.Cu' : layerId === 2 && pad.layerId === 2 ? 'B.Cu' : layerNameOf(pad.layerId === 12 ? 1 : pad.layerId),
            x: round4(px * MIL_MM),
            y: round4(py * MIL_MM),
            w: round4(pad.width * MIL_MM),
            h: round4(pad.height * MIL_MM),
            shape,
            angle: (angle + pad.angle) % 360,
            ...(through ? { through: true } : {}),
            ...(pad.drill > 0 ? { drill: round4(pad.drill * MIL_MM) } : {}),
            ...(net ? { net } : {}),
            ...(pad.number ? { pin: pad.number } : {}),
          })
        }
        for (const poly of footprint.polys) {
          if (poly.layerId !== 3 && poly.layerId !== 4) continue
          const points = poly.points.map(([x, y]) => {
            const [offsetX, offsetY] = rotatePoint(x, y, angle)
            return [round4((cx + offsetX) * MIL_MM), round4((cy + offsetY) * MIL_MM)]
          })
          items.push({ t: 'poly', layer: poly.layerId === 4 ? 'B.SilkS' : 'F.SilkS', points, width: round4((poly.width || 6) * MIL_MM), fill: false })
        }
      }
    }

    for (const record of main.records) {
      if (record.type === 'LINE') {
        const body = record.body
        const layerId = num(body.layerId, 1)
        if (!isCopperId(layerId)) continue
        const x1 = num(body.startX)
        const y1 = num(body.startY)
        const x2 = num(body.endX)
        const y2 = num(body.endY)
        track(x1, y1)
        track(x2, y2)
        segmentCount += 1
        const length = Math.hypot(x2 - x1, y2 - y1)
        trackLengthMm += length * MIL_MM
        const net = text(body.netName)
        if (net) trackNetsSeen.set(net, (trackNetsSeen.get(net) || 0) + 1)
        items.push({
          t: 'line', layer: layerNameOf(layerId), cap: 'round',
          x1: round4(x1 * MIL_MM), y1: round4(y1 * MIL_MM), x2: round4(x2 * MIL_MM), y2: round4(y2 * MIL_MM),
          width: round4(num(body.width, 10) * MIL_MM), ...(net ? { net } : {}),
        })
        continue
      }
      if (record.type === 'VIA') {
        const body = record.body
        const x = num(body.centerX)
        const y = num(body.centerY)
        track(x, y)
        viaCount += 1
        const net = text(body.netName)
        if (net) trackNetsSeen.set(net, (trackNetsSeen.get(net) || 0) + 1)
        items.push({ t: 'via', layer: 'via', x: round4(x * MIL_MM), y: round4(y * MIL_MM), size: round4(num(body.viaDiameter, 26) * MIL_MM), drill: round4(num(body.holeDiameter, 12) * MIL_MM), ...(net ? { net } : {}) })
      }
    }
  } catch (error) {
    warn(warnings, 'PCB 记录解析中断：' + (error && error.message ? error.message : String(error)))
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxY)) {
    minX = 0
    maxY = 0
    maxX = 0
    minY = 0
  }
  const widthMm = Math.max(0, (maxX - minX) * MIL_MM)
  const heightMm = Math.max(0, (maxY - minY) * MIL_MM)
  for (const item of items) {
    item.x = typeof item.x === 'number' ? round4(item.x - minX * MIL_MM) : item.x
    item.x1 = typeof item.x1 === 'number' ? round4(item.x1 - minX * MIL_MM) : item.x1
    item.x2 = typeof item.x2 === 'number' ? round4(item.x2 - minX * MIL_MM) : item.x2
    if (Array.isArray(item.points)) item.points = item.points.map(([x, y]) => [round4(x - minX * MIL_MM), y])
  }
  flipY(items, maxY * MIL_MM)
  for (const footprint of footprints) {
    footprint.x = round4(footprint.x - minX * MIL_MM)
    footprint.y = round4(maxY * MIL_MM - footprint.y)
  }
  for (const pin of pins) {
    pin.x = round4(pin.x - minX * MIL_MM)
    pin.y = round4(maxY * MIL_MM - pin.y)
  }
  if (outline.length > 1) {
    const points = outline.map(([x, y]) => [round4((x - minX) * MIL_MM), round4((maxY - y) * MIL_MM)])
    items.push({ t: 'poly', layer: 'Edge.Cuts', points, width: 0.15, fill: false })
  }

  const netNames = new Set([...padNetsSeen.keys(), ...trackNetsSeen.keys()])
  const netList = [...netNames]
    .map((name) => ({ name, padCount: padNetsSeen.get(name) || 0, trackCount: trackNetsSeen.get(name) || 0 }))
    .sort((left, right) => right.padCount - left.padCount || left.name.localeCompare(right.name))
    .map((net, index) => ({ id: index + 1, ...net }))
  const usedCopper = new Set(items.filter((item) => item.layer && /^(F\.Cu|B\.Cu|In\d+\.Cu)$/.test(item.layer)).map((item) => item.layer))
  // 铜层总数按「顶层 + 底层 + 用到的最深内层」推断：只在顶层走线时仍应报 2 层。
  let deepestInner = 0
  for (const name of usedCopper) {
    const inner = /^In(\d+)\.Cu$/.exec(name)
    if (inner) deepestInner = Math.max(deepestInner, Number(inner[1]))
  }
  const boardLayers = []
  for (const layer of layers) {
    if (!isCopperId(layer.id)) continue
    if (!usedCopper.has(layer.name) && layer.name !== 'F.Cu' && layer.name !== 'B.Cu') continue
    boardLayers.push({ name: layer.name, kind: 'copper', visible: true })
  }
  for (const extra of ['F.SilkS', 'B.SilkS', 'Edge.Cuts']) {
    if (extra === 'Edge.Cuts' && !outline.length) continue
    boardLayers.push({ name: extra, kind: extra === 'Edge.Cuts' ? 'edge' : 'silkscreen', visible: true })
  }
  const board = {
    bbox: { x: 0, y: 0, w: round4(widthMm), h: round4(heightMm) },
    areaMm2: round4(widthMm * heightMm),
    thicknessMm: 1.6,
    copperLayerCount: Math.max(2, deepestInner + 2),
    layers: boardLayers,
    stackup: [],
    outlineClosed: outline.length > 2,
    stats: {
      footprints: footprints.length,
      pads: padCount,
      segments: segmentCount,
      vias: viaCount,
      zones: 0,
      nets: netNames.size,
      trackLengthMm: round4(trackLengthMm),
      drillCount: viaCount + pins.filter((pin) => num(pin.drill) > 0).length,
      componentCount: footprints.length,
    },
    generator: 'easyeda-pro-eprj3',
    formatVersion: text(indexInfo.format),
  }

  return {
    board,
    pcb: { items, footprints, nets: netList, pins },
  }
}

function readSymbolDoc(doc) {
  const parts = new Map()
  const ensure = (partId) => {
    if (!parts.has(partId)) parts.set(partId, { id: partId, rects: [], polys: [], lines: [], pins: [], circles: [] })
    return parts.get(partId)
  }
  const pinAttrs = new Map()
  for (const record of doc.records) {
    if (record.type === 'ATTR') {
      const parentId = text(record.body.parentId)
      if (parentId && ['Pin Name', 'Pin Number'].includes(text(record.body.key))) {
        if (!pinAttrs.has(parentId)) pinAttrs.set(parentId, {})
        pinAttrs.get(parentId)[text(record.body.key)] = text(record.body.value)
      }
      continue
    }
    if (record.type === 'PART') {
      ensure(text(record.head.id) || text(record.body.title) || 'part')
      continue
    }
    if (!['RECT', 'POLY', 'LINE', 'PIN', 'CIRCLE'].includes(record.type)) continue
    const partId = text(record.body.partId)
    if (!partId) continue
    const part = ensure(partId)
    if (record.type === 'RECT') part.rects.push({ x1: num(record.body.dotX1), y1: num(record.body.dotY1), x2: num(record.body.dotX2), y2: num(record.body.dotY2) })
    else if (record.type === 'POLY') part.polys.push(parsePath(record.body.path))
    else if (record.type === 'LINE') part.lines.push({ x1: num(record.body.startX), y1: num(record.body.startY), x2: num(record.body.endX), y2: num(record.body.endY) })
    else if (record.type === 'CIRCLE') part.circles.push({ cx: num(record.body.centerX), cy: num(record.body.centerY), r: num(record.body.radius) })
    else if (record.type === 'PIN') {
      const attrs = pinAttrs.get(text(record.head.id)) || {}
      part.pins.push({
        x: num(record.body.x), y: num(record.body.y), length: num(record.body.length, 10), rotation: num(record.body.rotation),
        name: text(attrs['Pin Name']), number: text(attrs['Pin Number']),
      })
    }
  }
  return parts
}

function parseSchematicSheet(sheetFile, warnings) {
  const stat = fs.statSync(sheetFile)
  if (stat.size > MAX_FILE_BYTES) throw new Error('原理图源文件超过 ' + (MAX_FILE_BYTES / 1024 / 1024) + ' MB：' + path.basename(sheetFile))
  const { records, dropped } = readContainer(sheetFile)
  if (dropped) warn(warnings, '原理图文件有 ' + dropped + ' 行无法解析，已跳过。')
  const docs = splitDocs(records)
  const symbolDocs = new Map()
  const footprintTitles = new Map()
  let page = null
  for (const doc of docs) {
    if (doc.type === 'SYMBOL') symbolDocs.set(doc.uuid, readSymbolDoc(doc))
    else if (doc.type === 'FOOTPRINT') footprintTitles.set(doc.uuid, readMetaTitle(doc))
    else if (doc.type === 'SCH_PAGE') page = doc
  }
  if (!page) return null

  const items = []
  const symbols = []
  const attrByParent = new Map()
  for (const record of page.records) {
    if (record.type !== 'ATTR') continue
    const parentId = text(record.body.parentId)
    if (!parentId) continue
    if (!attrByParent.has(parentId)) attrByParent.set(parentId, new Map())
    attrByParent.get(parentId).set(text(record.body.key), record.body.value)
  }

  for (const record of page.records) {
    if (record.type !== 'COMPONENT') continue
    const body = record.body
    const compId = text(record.head.id)
    const attrs = attrByParent.get(compId) || new Map()
    const ref = text(attrs.get('Designator'))
    let symbolUuid = text(attrs.get('Symbol'))
    if (!symbolUuid) {
      try {
        const device = JSON.parse(text(body.attrs && body.attrs.DeviceName) || '{}')
        symbolUuid = text(device.uuid)
      } catch {
        symbolUuid = ''
      }
    }
    const parts = symbolDocs.get(symbolUuid) || null
    const x = num(body.x)
    const y = num(body.y)
    const angle = num(body.rotation)
    if (parts) {
      for (const part of parts.values()) {
        for (const rect of part.rects) {
          const [ax, ay] = rotatePoint(rect.x1, rect.y1, angle)
          const [bx, by] = rotatePoint(rect.x2, rect.y2, angle)
          items.push({
            t: 'rect', layer: 'sch',
            x: round4(Math.min(x + ax, x + bx) * SCH_UNIT_MM), y: round4(Math.min(y + ay, y + by) * SCH_UNIT_MM),
            w: round4(Math.abs(bx - ax) * SCH_UNIT_MM), h: round4(Math.abs(by - ay) * SCH_UNIT_MM), width: 0.15,
          })
        }
        for (const poly of part.polys) {
          const points = poly.map(([px, py]) => {
            const [rx, ry] = rotatePoint(px, py, angle)
            return [round4((x + rx) * SCH_UNIT_MM), round4((y + ry) * SCH_UNIT_MM)]
          })
          if (points.length > 1) items.push({ t: 'poly', layer: 'sch', points, width: 0.15, fill: false })
        }
        for (const line of part.lines) {
          const [ax, ay] = rotatePoint(line.x1, line.y1, angle)
          const [bx, by] = rotatePoint(line.x2, line.y2, angle)
          items.push({ t: 'line', layer: 'sch', x1: round4((x + ax) * SCH_UNIT_MM), y1: round4((y + ay) * SCH_UNIT_MM), x2: round4((x + bx) * SCH_UNIT_MM), y2: round4((y + by) * SCH_UNIT_MM), width: 0.15 })
        }
        for (const circle of part.circles) {
          const [rx, ry] = rotatePoint(circle.cx, circle.cy, angle)
          items.push({ t: 'circle', layer: 'sch', cx: round4((x + rx) * SCH_UNIT_MM), cy: round4((y + ry) * SCH_UNIT_MM), r: round4(circle.r * SCH_UNIT_MM), width: 0.15 })
        }
        for (const pin of part.pins) {
          const [ax, ay] = rotatePoint(pin.x, pin.y, angle)
          const endX = pin.x + pin.length * Math.cos((pin.rotation * Math.PI) / 180)
          const endY = pin.y + pin.length * Math.sin((pin.rotation * Math.PI) / 180)
          const [bx, by] = rotatePoint(endX, endY, angle)
          const degrees = Math.round((Math.atan2(by - ay, bx - ax) * 180) / Math.PI)
          items.push({
            t: 'pin', layer: 'sch-pin',
            x: round4((x + ax) * SCH_UNIT_MM), y: round4((y + ay) * SCH_UNIT_MM),
            x2: round4((x + bx) * SCH_UNIT_MM), y2: round4((y + by) * SCH_UNIT_MM),
            name: pin.name, number: pin.number, length: round4(pin.length * SCH_UNIT_MM), angle: (degrees + 360) % 360,
          })
        }
      }
    }
    if (!ref) continue
    const footprintName = footprintTitles.get(text(attrs.get('Footprint'))) || ''
    const value = text(attrs.get('Name'))
    symbols.push({
      ref, value, footprint: footprintName, libId: footprintName, unit: 1, dnp: false, inBom: true,
      x: round4(x * SCH_UNIT_MM), y: round4(y * SCH_UNIT_MM), angle,
    })
    if (value) items.push({ t: 'text', layer: 'sch', x: round4((x + 30) * SCH_UNIT_MM), y: round4((y - 22) * SCH_UNIT_MM), text: value, height: 2.2 })
    items.push({ t: 'text', layer: 'sch', x: round4((x + 30) * SCH_UNIT_MM), y: round4((y + 22) * SCH_UNIT_MM), text: ref, height: 2.2 })
  }

  const wireNets = new Map()
  for (const record of page.records) {
    if (record.type !== 'WIRE') continue
    const wireId = text(record.head.id)
    const attrs = attrByParent.get(wireId) || new Map()
    const net = text(attrs.get('NET'))
    for (const line of page.records) {
      if (line.type !== 'LINE' || text(line.body.lineGroup) !== wireId) continue
      const item = {
        t: 'line', layer: 'sch-wire',
        x1: round4(num(line.body.startX) * SCH_UNIT_MM), y1: round4(num(line.body.startY) * SCH_UNIT_MM),
        x2: round4(num(line.body.endX) * SCH_UNIT_MM), y2: round4(num(line.body.endY) * SCH_UNIT_MM),
        width: 0.2,
      }
      if (net) item.net = net
      items.push(item)
      if (net) wireNets.set(net, (wireNets.get(net) || 0) + 1)
    }
  }

  let maxY = 0
  for (const item of items) {
    for (const value of [item.y, item.y1, item.y2, item.cy]) if (typeof value === 'number') maxY = Math.max(maxY, value)
    if (Array.isArray(item.points)) for (const [, py] of item.points) maxY = Math.max(maxY, py)
  }
  flipY(items, maxY)
  for (const symbol of symbols) symbol.y = round4(maxY - symbol.y)

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let bottom = -Infinity
  for (const item of items) {
    const points = []
    if (typeof item.x === 'number' && typeof item.y === 'number') points.push([item.x, item.y], [item.x + (item.w || 0), item.y + (item.h || 0)])
    if (typeof item.x1 === 'number') points.push([item.x1, item.y1], [item.x2, item.y2])
    if (Array.isArray(item.points)) points.push(...item.points)
    if (typeof item.cx === 'number') points.push([item.cx - item.r, item.cy - item.r], [item.cx + item.r, item.cy + item.r])
    for (const [px, py] of points) {
      minX = Math.min(minX, px)
      minY = Math.min(minY, py)
      maxX = Math.max(maxX, px)
      bottom = Math.max(bottom, py)
    }
  }
  const bbox = Number.isFinite(minX) ? { x: round4(minX), y: round4(minY), w: round4(maxX - minX), h: round4(bottom - minY) } : null
  return {
    schematic: { bbox, items, sheets: [], symbols },
    symbols,
    nets: [...wireNets.keys()],
  }
}

/** 读取一个 eprj3 工程，返回模型片段。 */
export function parseEprj3Project(indexFile) {
  const warnings = []
  const info = readIndex(indexFile)
  const dir = path.dirname(indexFile)
  const pcbFiles = []
  const pcbDir = path.join(dir, 'pcb')
  try {
    for (const file of fs.readdirSync(pcbDir)) if (file.toLowerCase().endsWith('.epcb2')) pcbFiles.push(path.join(pcbDir, file))
  } catch {
    warn(warnings, '工程目录里没有 pcb/ 源文件，PCB 预览与网络表跳过。')
  }
  const boardResult = pcbFiles.length ? parsePcbBoard(info, pcbFiles.sort()[0], warnings) : { board: null, pcb: { items: [], footprints: [], nets: [], pins: [] } }

  let schematic = { bbox: null, items: [], sheets: [], symbols: [] }
  const symbols = []
  const schematics = []
  const schematicNets = []
  for (const schematicInfo of info.schematics) {
    const folder = path.join(dir, 'sch', schematicInfo.name)
    let files = []
    try {
      files = fs.readdirSync(folder).filter((file) => file.toLowerCase().endsWith('.esch2')).sort()
    } catch {
      warn(warnings, '原理图目录不存在：sch/' + schematicInfo.name)
      continue
    }
    for (const file of files) {
      schematics.push(path.join(folder, file))
      try {
        const parsed = parseSchematicSheet(path.join(folder, file), warnings)
        if (!parsed) continue
        if (!schematic.items.length) schematic = parsed.schematic
        else {
          schematic.items.push(...parsed.schematic.items)
          schematic.symbols.push(...parsed.schematic.symbols)
        }
        symbols.push(...parsed.symbols)
        schematicNets.push(...parsed.nets)
        if (parsed.schematic.bbox && !schematic.bbox) schematic.bbox = parsed.schematic.bbox
      } catch (error) {
        warn(warnings, '原理图解析失败（' + file + '）：' + (error && error.message ? error.message : String(error)))
      }
    }
  }

  return {
    name: info.name,
    title: info.title,
    dir,
    indexFile,
    files: { pcb: pcbFiles.slice().sort(), schematics },
    board: boardResult.board,
    pcb: boardResult.pcb,
    schematic,
    symbols,
    schematicNets,
    warnings,
  }
}
