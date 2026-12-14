/**
 * FreeRouting 布线：把生成的 KiCad 工程导出成 Specctra DSN，调用开源布线器 FreeRouting 得到 SES，
 * 再把走线/过孔回灌到 .kicad_pcb。
 *
 * 布线器不随插件分发（GPL 体积大），首次使用时从官方 Release 下载对应平台 CLI 到本机缓存目录；
 * 网络不可用或平台不支持时调用方应回退到内置自动布线结果。DSN 坐标系采用 KiCad 导出的惯例：
 * 单位 um、y 轴取反；SES 回灌时再换回毫米与 y 向下。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import https from 'node:https'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadProjectModel, resolveProjectTarget } from './model.js'

const here = path.dirname(fileURLToPath(import.meta.url))

const FREEROUTING_VERSION = '2.6.0'
const RELEASE_BASE = 'https://github.com/freerouting/freerouting/releases/download/v' + FREEROUTING_VERSION
const SCALE = 1000
const DEFAULT_COPPER_LAYERS = ['F.Cu', 'B.Cu']

function cacheRoot() {
  const home = process.env.PLANB_HOME || path.join(os.homedir(), '.planb-dsh')
  return path.join(home, 'cache', 'freerouting')
}

function platformAsset() {
  const platform = process.platform
  const arch = process.arch
  if (platform === 'darwin') return 'freerouting-cli-' + FREEROUTING_VERSION + '-macos-' + (arch === 'arm64' ? 'arm64' : 'x64') + '.tar.gz'
  if (platform === 'linux') return 'freerouting-cli-' + FREEROUTING_VERSION + '-linux-' + (arch === 'arm64' ? 'arm64' : 'x64') + '.tar.gz'
  if (platform === 'win32') return 'freerouting-cli-' + FREEROUTING_VERSION + '-windows-x64.zip'
  return ''
}

function download(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('下载重定向次数过多'))
    const request = https.get(url, { headers: { 'User-Agent': 'iuniva-PCB' } }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        response.resume()
        const next = new URL(response.headers.location, url).toString()
        return download(next, dest, redirects + 1).then(resolve, reject)
      }
      if (response.statusCode !== 200) {
        response.resume()
        return reject(new Error('下载失败：HTTP ' + response.statusCode))
      }
      const stream = fs.createWriteStream(dest)
      response.pipe(stream)
      stream.on('finish', () => stream.close(() => resolve(dest)))
      stream.on('error', reject)
      response.on('error', reject)
    })
    request.on('error', reject)
    request.setTimeout(120000, () => request.destroy(new Error('下载超时')))
  })
}

/** 确保本机有可用的 FreeRouting CLI，返回可执行文件路径。 */
export async function ensureFreerouting(logger) {
  const asset = platformAsset()
  if (!asset) throw new Error('当前平台没有可用的布线组件')
  const dir = path.join(cacheRoot(), FREEROUTING_VERSION, process.platform + '-' + process.arch)
  const binary = path.join(dir, process.platform === 'win32' ? 'freerouting-cli.exe' : 'freerouting-cli')
  if (fs.existsSync(binary)) return binary
  fs.mkdirSync(dir, { recursive: true })
  const archive = path.join(dir, asset)
  if (!fs.existsSync(archive) || fs.statSync(archive).size < 1024 * 1024) {
    // 优先用安装包内置的平台组件，离线也能首次使用；没有内置时再下载。
    const bundled = path.join(here, '..', 'native', 'freerouting', asset)
    if (fs.existsSync(bundled)) {
      fs.copyFileSync(bundled, archive)
      if (logger) logger.info('使用内置布线组件：' + asset)
    } else {
      if (logger) logger.info('下载布线组件（首次使用）：' + asset)
      await download(RELEASE_BASE + '/' + asset, archive)
    }
  }
  execFileSync('tar', ['-xf', archive, '-C', dir], { stdio: 'ignore' })
  if (!fs.existsSync(binary)) throw new Error('布线组件解压后未找到可执行文件')
  fs.chmodSync(binary, 0o755)
  return binary
}

/** 把一段线裁到矩形内（Liang–Barsky）；完全在外返回 null。 */
export function clipSegmentToRect(ax, ay, bx, by, rect) {
  const dx = bx - ax
  const dy = by - ay
  const p = [-dx, dx, -dy, dy]
  const q = [ax - rect.x1, rect.x2 - ax, ay - rect.y1, rect.y2 - ay]
  let t0 = 0
  let t1 = 1
  for (let index = 0; index < 4; index += 1) {
    if (p[index] === 0) {
      if (q[index] < 0) return null
      continue
    }
    const ratio = q[index] / p[index]
    if (p[index] < 0) {
      if (ratio > t1) return null
      if (ratio > t0) t0 = ratio
    } else {
      if (ratio < t0) return null
      if (ratio < t1) t1 = ratio
    }
  }
  return [[ax + t0 * dx, ay + t0 * dy], [ax + t1 * dx, ay + t1 * dy]]
}

/**
 * 回灌前把越界走线裁到板框内、丢弃板外过孔。
 * 布线器边界带余量时会把铜走到板外；直接回灌会让 preview 出现“铜跑出板框”。
 */
export function clipRoutingToBoard(routing, bbox, inset = 0.05) {
  if (!routing || !bbox || !(Number(bbox.w) > 0) || !(Number(bbox.h) > 0)) {
    return { routing, clippedWires: 0, droppedVias: 0 }
  }
  const rect = {
    x1: Number(bbox.x) + inset,
    y1: Number(bbox.y) + inset,
    x2: Number(bbox.x) + Number(bbox.w) - inset,
    y2: Number(bbox.y) + Number(bbox.h) - inset,
  }
  let clippedWires = 0
  const wires = []
  for (const wire of routing.wires || []) {
    for (let index = 1; index < wire.points.length; index += 1) {
      const from = wire.points[index - 1]
      const to = wire.points[index]
      const clipped = clipSegmentToRect(from.x, from.y, to.x, to.y, rect)
      if (!clipped) {
        clippedWires += 1
        continue
      }
      if (Math.abs(clipped[0][0] - from.x) > 1e-6 || Math.abs(clipped[0][1] - from.y) > 1e-6
        || Math.abs(clipped[1][0] - to.x) > 1e-6 || Math.abs(clipped[1][1] - to.y) > 1e-6) {
        clippedWires += 1
      }
      if (Math.hypot(clipped[1][0] - clipped[0][0], clipped[1][1] - clipped[0][1]) < 1e-6) continue
      wires.push({ netName: wire.netName, layer: wire.layer, width: wire.width, points: [{ x: clipped[0][0], y: clipped[0][1] }, { x: clipped[1][0], y: clipped[1][1] }] })
    }
  }
  const vias = (routing.vias || []).filter((via) => via.x >= rect.x1 && via.x <= rect.x2 && via.y >= rect.y1 && via.y <= rect.y2)
  return { routing: { wires, vias }, clippedWires, droppedVias: (routing.vias || []).length - vias.length }
}

function sanitize(value) {
  return String(value || '').replace(/[^A-Za-z0-9_.+-]/g, '_').replace(/^_+|_+$/g, '') || 'X'
}

function padKey(pad) {
  const w = (Number(pad.w) || 0.5).toFixed(3)
  const h = (Number(pad.h) || Number(pad.w) || 0.5).toFixed(3)
  const kind = pad.shape === 'circle' || pad.shape === 'oval' ? 'circle' : 'rect'
  const through = Number(pad.drill) > 0 ? 'tht' : 'smd'
  return kind + '_' + w + '_' + h + '_' + through
}

function padstackLines(id, pad, copperLayers) {
  const w = (Number(pad.w) || 0.5) * SCALE
  const h = (Number(pad.h) || Number(pad.w) || 0.5) * SCALE
  const through = Number(pad.drill) > 0
  const layers = through ? (copperLayers || DEFAULT_COPPER_LAYERS) : [String(pad.layer || 'F.Cu').startsWith('B.') ? 'B.Cu' : 'F.Cu']
  const lines = ['    (padstack ' + id]
  for (const layer of layers) {
    if (pad.shape === 'circle' || pad.shape === 'oval') lines.push('      (shape (circle ' + layer + ' ' + (Math.max(w, h) / 2).toFixed(3) + '))')
    else lines.push('      (shape (rect ' + layer + ' ' + (-w / 2).toFixed(3) + ' ' + (-h / 2).toFixed(3) + ' ' + (w / 2).toFixed(3) + ' ' + (h / 2).toFixed(3) + '))')
  }
  lines.push('      (attach off)')
  lines.push('    )')
  return lines.join('\n')
}

/**
 * 由解析后的工程模型构建 Specctra DSN。
 * @param {Record<string, unknown>} model
 * @param {{ margin?: number }} [options]
 */
/** 在焊盘图元里找与引脚坐标最近的焊盘，用于取尺寸/形状。 */
function padForPin(pin, pads) {
  let best = null
  let bestDistance = Infinity
  for (const pad of pads) {
    const distance = Math.hypot(Number(pad.x) - Number(pin.x), Number(pad.y) - Number(pin.y))
    if (distance < bestDistance) { bestDistance = distance; best = pad }
  }
  if (best && bestDistance <= 0.4) return best
  return { w: pin.drill > 0 ? 1.5 : 1.2, h: pin.drill > 0 ? 1.5 : 1.2, shape: 'circle', drill: Number(pin.drill) || 0, layer: pin.layer || 'F.Cu' }
}

/**
 * 由解析后的工程模型构建 Specctra DSN。
 *
 * 焊盘归属直接使用解析器给出的 pin 数据（ref/pin/网络/坐标），不再按距离猜封装，
 * 密排板上也不会把相邻器件的焊盘算错；每个封装的 image 引脚按真实坐标偏移导出。
 * @param {Record<string, unknown>} model
 * @param {{ margin?: number }} [options]
 */
export function buildDsn(model, options = {}) {
  const board = (model && model.board) || {}
  const bbox = board.bbox || { x: 0, y: 0, w: 20, h: 20 }
  // boundary 留 5 mm 余量保证布线完成，越界铜在回灌前统一裁到板内（见 clipRoutingToBoard）。
  const marginMm = options.margin === undefined ? 5 : Number(options.margin)
  const margin = (Number.isFinite(marginMm) ? marginMm : 5) * SCALE
  const items = (model.pcb && model.pcb.items) || []
  const footprints = (model.pcb && model.pcb.footprints) || []
  const pins = (model.pcb && model.pcb.pins) || []
  const pads = items.filter((item) => item.t === 'pad')
  // 层数从工程里取：F.Cu / In*.Cu / B.Cu，顺序保持文件顺序，保证内层也能参与布线。
  const copperLayers = ((model.board && model.board.layers) || [])
    .filter((layer) => layer && layer.kind === 'copper')
    .map((layer) => layer.name)
  const resolvedLayers = copperLayers.length >= 2 ? copperLayers : DEFAULT_COPPER_LAYERS
  const pinsByRef = new Map()
  for (const pin of pins) {
    const ref = String(pin.ref || '').trim()
    if (!ref) continue
    if (!pinsByRef.has(ref)) pinsByRef.set(ref, [])
    pinsByRef.get(ref).push(pin)
  }
  const images = new Map()
  const imageByRef = new Map()
  const padstacks = new Map()
  const netPads = new Map()
  for (const footprint of footprints) {
    const ref = String(footprint.ref || '').trim()
    if (!ref) continue
    const own = pinsByRef.get(ref) || []
    if (!own.length) continue
    const pinSignature = own.map((pin) => sanitize(pin.pin || '1')).join('-')
    const imageKey = sanitize(footprint.libId || 'fp') + '_' + own.length + 'p' + (pinSignature ? '_' + pinSignature : '')
    if (!images.has(imageKey)) {
      const imageLines = ['    (image ' + imageKey]
      for (const pin of own) {
        const pad = padForPin(pin, pads)
        const id = sanitize(padKey(pad))
        if (!padstacks.has(id)) padstacks.set(id, padstackLines(id, pad, resolvedLayers))
        const dx = ((Number(pin.x) - Number(footprint.x)) * SCALE).toFixed(3)
        const dy = (-(Number(pin.y) - Number(footprint.y)) * SCALE).toFixed(3)
        imageLines.push('      (pin ' + id + ' ' + sanitize(pin.pin || '1') + ' ' + dx + ' ' + dy + ')')
      }
      imageLines.push('    )')
      images.set(imageKey, imageLines.join('\n'))
    }
    imageByRef.set(ref, imageKey)
    for (const pin of own) {
      const net = String(pin.net || '').trim()
      // 单脚哑网络会被布线器裁掉，起不到 keepout 作用；无网络焊盘保持现状，由 eprj3 导出报告标注。
      if (!net) continue
      if (!netPads.has(net)) netPads.set(net, [])
      netPads.get(net).push(ref + '-' + sanitize(pin.pin || '1'))
    }
  }
  if (!images.size) throw new Error('工程里没有可布线的封装/焊盘')
  const out = []
  out.push('(pcb board.dsn')
  out.push('  (parser')
  out.push('    (string_quote ")')
  out.push('    (space_in_quoted_tokens on)')
  out.push('    (host_cad "planb")')
  out.push('    (host_version "0.1")')
  out.push('  )')
  out.push('  (resolution um 10)')
  out.push('  (unit um)')
  out.push('  (structure')
  resolvedLayers.forEach((layer, index) => {
    out.push('    (layer ' + layer)
    out.push('      (type signal)')
    out.push('      (property')
    out.push('        (index ' + index + ')')
    out.push('      )')
    out.push('    )')
  })
  const x0 = (bbox.x * SCALE - margin).toFixed(3)
  const x1 = ((bbox.x + bbox.w) * SCALE + margin).toFixed(3)
  const y0 = (-(bbox.y + bbox.h) * SCALE - margin).toFixed(3)
  const y1 = (-bbox.y * SCALE + margin).toFixed(3)
  out.push('    (boundary')
  out.push('      (path pcb 0  ' + x0 + ' ' + y0 + '  ' + x1 + ' ' + y0 + '  ' + x1 + ' ' + y1 + '  ' + x0 + ' ' + y1 + '  ' + x0 + ' ' + y0 + ')')
  out.push('    )')
  out.push('    (via "Via[0-1]_800:400_um")')
  out.push('    (rule')
  out.push('      (width 250)')
  out.push('      (clearance 200)')
  out.push('    )')
  out.push('  )')
  out.push('  (placement')
  for (const footprint of footprints) {
    const ref = String(footprint.ref || '').trim()
    const imageKey = imageByRef.get(ref)
    if (!ref || !imageKey) continue
    out.push('    (component ' + imageKey)
    out.push('      (place ' + ref + ' ' + (Number(footprint.x) * SCALE).toFixed(3) + ' ' + (-Number(footprint.y) * SCALE).toFixed(3) + ' front 0)')
    out.push('    )')
  }
  out.push('  )')
  out.push('  (library')
  for (const text of images.values()) out.push(text)
  for (const text of padstacks.values()) out.push(text)
  out.push('    (padstack "Via[0-1]_800:400_um"')
  // 过孔铜环直径必须按真实 0.8 mm 写（曾写成 0.4 mm，布线器按更小的过孔留间距，回灌后与真实过孔重叠）。
  for (const layer of resolvedLayers) out.push('      (shape (circle ' + layer + ' 800))')
  out.push('      (attach off)')
  out.push('    )')
  out.push('  )')
  out.push('  (network')
  for (const [net, pinsOfNet] of netPads) out.push('    (net ' + sanitize(net) + ' (pins ' + pinsOfNet.join(' ') + '))')
  out.push('    (class kicad_default')
  for (const net of netPads.keys()) out.push('      ' + sanitize(net))
  out.push('      (circuit')
  out.push('        (use_via "Via[0-1]_800:400_um")')
  out.push('      )')
  out.push('      (rule')
  out.push('        (width 250)')
  out.push('        (clearance 200)')
  out.push('      )')
  out.push('    )')
  out.push('  )')
  out.push('  (wiring')
  out.push('  )')
  out.push(')')
  return { text: out.join('\n'), netMap: Object.fromEntries([...netPads.keys()].map((net) => [sanitize(net), net])), layers: resolvedLayers }
}

function tokenizeSexp(text) {
  const tokens = []
  let index = 0
  while (index < text.length) {
    const char = text[index]
    if (/\s/.test(char)) { index += 1; continue }
    if (char === '"') {
      let value = ''
      index += 1
      while (index < text.length && text[index] !== '"') { value += text[index]; index += 1 }
      index += 1
      tokens.push({ type: 'string', value })
      continue
    }
    if (char === '(' || char === ')') { tokens.push({ type: 'paren', value: char }); index += 1; continue }
    let value = ''
    while (index < text.length && !/[\s()]/.test(text[index])) { value += text[index]; index += 1 }
    tokens.push({ type: 'atom', value })
  }
  return tokens
}

function parseSexp(text) {
  const tokens = tokenizeSexp(text)
  let index = 0
  const parseNode = () => {
    if (tokens[index] && tokens[index].value === '(') {
      index += 1
      const list = []
      while (index < tokens.length && tokens[index].value !== ')') list.push(parseNode())
      index += 1
      return list
    }
    const token = tokens[index++]
    if (!token) return null
    return token.value
  }
  return parseNode()
}

function listHead(node) {
  return Array.isArray(node) && typeof node[0] === 'string' ? node[0] : ''
}

function nodeChildren(node, head) {
  return Array.isArray(node) ? node.filter((child) => listHead(child) === head) : []
}

/** 解析 FreeRouting 输出的 SES，返回走线与过孔（毫米、y 向下）。 */
export function parseSes(sesText) {
  const root = parseSexp(sesText)
  const routes = nodeChildren(root, 'routes')[0]
  const network = routes ? nodeChildren(routes, 'network_out')[0] : null
  if (!network) throw new Error('SES 里没有 network_out 路由数据')
  const wires = []
  const vias = []
  for (const netNode of nodeChildren(network, 'net')) {
    const netName = String(netNode[1] || '')
    for (const wire of nodeChildren(netNode, 'wire')) {
      for (const pathNode of nodeChildren(wire, 'path')) {
        const layer = String(pathNode[1] || 'F.Cu')
        const width = Number(pathNode[2]) / 10000
        const points = []
        for (let i = 3; i + 1 < pathNode.length; i += 2) points.push({ x: Number(pathNode[i]) / 10000, y: -Number(pathNode[i + 1]) / 10000 })
        if (points.length >= 2) wires.push({ netName, layer, width: width > 0 ? width : 0.25, points })
      }
    }
    // FreeRouting 的 via 是 (via "Via[0-1]_800:400_um" x y)，不是 (via (at ...))。
    for (const via of nodeChildren(netNode, 'via')) {
      const padstack = String(via[1] || '')
      const x = Number(via[2])
      const y = Number(via[3])
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      const sizeMatch = padstack.match(/(\d+):(\d+)/)
      const size = sizeMatch ? Number(sizeMatch[1]) / 1000 : 0.8
      const drill = sizeMatch ? Number(sizeMatch[2]) / 1000 : 0.4
      vias.push({ netName, x: x / 10000, y: -y / 10000, size, drill })
    }
  }
  return { wires, vias }
}

function stripRoutingBlocks(pcbText) {
  const lines = pcbText.split('\n')
  const output = []
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    if (/^\s*\((segment|via)\b/.test(line)) {
      let depth = (line.match(/\(/g) || []).length - (line.match(/\)/g) || []).length
      while (depth > 0 && index + 1 < lines.length) {
        index += 1
        depth += (lines[index].match(/\(/g) || []).length - (lines[index].match(/\)/g) || []).length
      }
      continue
    }
    output.push(line)
  }
  return output
}

/** 把 SES 走线写入 kicad_pcb 文本（替换已有走线）。 */
export function applyRouting(pcbText, routing, netNameToId) {
  const lines = stripRoutingBlocks(pcbText)
  const netId = (name) => {
    const original = netNameToId.map && netNameToId.map[name] ? netNameToId.map[name] : name
    const id = netNameToId.ids.get(original)
    return Number.isFinite(id) ? id : null
  }
  const insert = []
  for (const wire of routing.wires) {
    const id = netId(wire.netName)
    if (id === null) continue
    for (let i = 0; i + 1 < wire.points.length; i++) {
      const start = wire.points[i]
      const end = wire.points[i + 1]
      if (Math.hypot(end.x - start.x, end.y - start.y) < 0.001) continue
      insert.push('  (segment (start ' + start.x.toFixed(4) + ' ' + start.y.toFixed(4) + ') (end ' + end.x.toFixed(4) + ' ' + end.y.toFixed(4) + ') (width ' + wire.width.toFixed(4) + ') (layer "' + wire.layer + '") (net ' + id + ') (uuid "' + crypto.randomUUID() + '"))')
    }
  }
  for (const via of routing.vias) {
    const id = netId(via.netName)
    if (id === null) continue
    const viaSize = Number(via.size) > 0 ? Number(via.size) : 0.8
    const viaDrill = Number(via.drill) > 0 ? Number(via.drill) : 0.4
    insert.push('  (via (at ' + via.x.toFixed(4) + ' ' + via.y.toFixed(4) + ') (size ' + viaSize.toFixed(3) + ') (drill ' + viaDrill.toFixed(3) + ') (layers "F.Cu" "B.Cu") (net ' + id + ') (uuid "' + crypto.randomUUID() + '"))')
  }
  const closing = lines.map((line) => line.trim()).lastIndexOf(')')
  if (closing < 0) throw new Error('kicad_pcb 结构不完整')
  lines.splice(closing, 0, ...insert)
  return { text: lines.join('\n'), segments: insert.filter((line) => line.includes('(segment ')).length, vias: insert.filter((line) => line.includes('(via (')).length }
}

function parseNetTable(pcbText) {
  const ids = new Map()
  const pattern = /\(net\s+(\d+)\s+"((?:[^"\\]|\\.)*)"\)/g
  let match = pattern.exec(pcbText)
  while (match) {
    ids.set(match[2].replace(/\\"/g, '"'), Number(match[1]))
    match = pattern.exec(pcbText)
  }
  return ids
}

function readProjectBoard(projectDir) {
  const entries = fs.readdirSync(projectDir)
  const pcb = entries.find((name) => name.endsWith('.kicad_pcb'))
  if (!pcb) throw new Error('工程目录里没有 .kicad_pcb')
  return path.join(projectDir, pcb)
}

/**
 * 对工程执行 FreeRouting 布线并回灌。
 * @param {{ projectDir: string, model: Record<string, unknown>, logger?: { info: Function, warn: Function }, passes?: number }} input
 */
function scoreRouting(checked, routing, applied) {
  return (checked.openPins || 0) * 1000 + (checked.openNets ? checked.openNets.length : 0) * 100 + (applied.vias || 0) * 5 + (checked.totalLength || 0) * 0.5 + (routing.wires.length || 0) * 0.2
}

/** 检查每个网络的引脚是否在几何上连到同一块铜（区分层，过孔负责跨层）。 */
function verifyRouting(routing, netMap, pins, copperLayers, pads = []) {
  const layers = Array.isArray(copperLayers) && copperLayers.length ? copperLayers : ['F.Cu', 'B.Cu']
  const parent = new Map()
  const find = (key) => {
    if (!parent.has(key)) parent.set(key, key)
    let root = key
    while (parent.get(root) !== root) root = parent.get(root)
    let current = key
    while (parent.get(current) !== root) { const next = parent.get(current); parent.set(current, root); current = next }
    return root
  }
  const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(ra, rb) }
  const pointKey = (layer, x, y) => layer + '@' + x.toFixed(3) + ',' + y.toFixed(3)
  const netSegments = new Map()
  const netPoints = new Map()
  let totalLength = 0
  let minWidth = Infinity
  for (const wire of routing.wires) {
    const original = netMap[wire.netName] || wire.netName
    if (!netSegments.has(original)) netSegments.set(original, [])
    if (!netPoints.has(original)) netPoints.set(original, new Set())
    for (let i = 0; i < wire.points.length; i += 1) {
      const point = wire.points[i]
      const key = pointKey(wire.layer, point.x, point.y)
      netPoints.get(original).add(key)
      find(key)
      if (i > 0) {
        const previous = wire.points[i - 1]
        union(key, pointKey(wire.layer, previous.x, previous.y))
        totalLength += Math.hypot(point.x - previous.x, point.y - previous.y)
        minWidth = Math.min(minWidth, wire.width)
        netSegments.get(original).push({ x1: previous.x, y1: previous.y, x2: point.x, y2: point.y, width: wire.width, layer: wire.layer })
      }
    }
  }
  // 过孔、通孔焊盘会把同一位置的所有铜层连起来；否则分层判定会误报。
  for (const pad of pads) {
    if (!pad || !pad.through || !pad.net) continue
    const original = netMap[sanitize(pad.net)] || pad.net
    const keys = layers.map((layer) => pointKey(layer, Number(pad.x), Number(pad.y)))
    keys.forEach((key) => find(key))
    for (let i = 1; i < keys.length; i += 1) union(keys[0], keys[i])
    if (!netPoints.has(original)) netPoints.set(original, new Set())
    keys.forEach((key) => netPoints.get(original).add(key))
  }
  for (const via of routing.vias || []) {
    const original = netMap[via.netName] || via.netName
    const keys = layers.map((layer) => pointKey(layer, via.x, via.y))
    keys.forEach((key) => find(key))
    for (let i = 1; i < keys.length; i += 1) union(keys[0], keys[i])
    if (!netPoints.has(original)) netPoints.set(original, new Set())
    keys.forEach((key) => netPoints.get(original).add(key))
  }
  const distanceToSegment = (px, py, segment) => {
    const dx = segment.x2 - segment.x1
    const dy = segment.y2 - segment.y1
    const lengthSquared = dx * dx + dy * dy
    if (lengthSquared <= 1e-9) return Math.hypot(px - segment.x1, py - segment.y1)
    let t = ((px - segment.x1) * dx + (py - segment.y1) * dy) / lengthSquared
    t = Math.max(0, Math.min(1, t))
    return Math.hypot(px - (segment.x1 + t * dx), py - (segment.y1 + t * dy))
  }
  const pinsByNet = new Map()
  for (const pin of pins) {
    if (!pin || !pin.net) continue
    if (!pinsByNet.has(pin.net)) pinsByNet.set(pin.net, [])
    pinsByNet.get(pin.net).push(pin)
  }
  let openPins = 0
  const openNets = []
  const openPinsDetail = []
  for (const [net, pinList] of pinsByNet) {
    const points = netPoints.get(net) || new Set()
    const segments = netSegments.get(net) || []
    const roots = new Map()
    let unmatched = 0
    for (const pin of pinList) {
      const through = Number(pin.drill) > 0
      const allowedLayers = through ? layers : [String(pin.layer || 'F.Cu').startsWith('B.') ? 'B.Cu' : 'F.Cu']
      let matchedKey = null
      for (const layer of allowedLayers) {
        for (const key of points) {
          if (!key.startsWith(layer + '@')) continue
          const [x, y] = key.slice(layer.length + 1).split(',').map(Number)
          if (Math.hypot(x - pin.x, y - pin.y) <= 0.06) { matchedKey = key; break }
        }
        if (matchedKey) break
        for (const segment of segments) {
          if (segment.layer !== layer) continue
          if (distanceToSegment(Number(pin.x), Number(pin.y), segment) <= segment.width / 2 + 0.08) {
            matchedKey = pointKey(layer, segment.x1, segment.y1)
            break
          }
        }
        if (matchedKey) break
      }
      if (!matchedKey) {
        unmatched += 1
        openPinsDetail.push({ net, ref: pin.ref, pin: pin.pin, layer: pin.layer, x: pin.x, y: pin.y, reason: 'no-geometry' })
        continue
      }
      const root = find(matchedKey)
      roots.set(root, (roots.get(root) || 0) + 1)
      pin._root = root
    }
    if (unmatched > 0 || roots.size > 1) {
      openNets.push(net)
      if (roots.size <= 1) openPins += unmatched
      else {
        const sorted = [...roots.values()].sort((a, b) => b - a)
        openPins += sorted.slice(1).reduce((sum, count) => sum + count, 0) + unmatched
        for (const pin of pinList) {
          if (pin._root && pin._root !== [...roots.entries()].sort((a, b) => b[1] - a[1])[0][0]) openPinsDetail.push({ net, ref: pin.ref, pin: pin.pin, layer: pin.layer, x: pin.x, y: pin.y, reason: 'disconnected' })
        }
      }
    }
  }
  return {
    openPins,
    openNets,
    openPinsDetail: openPinsDetail.slice(0, 40),
    totalLength: Math.round(totalLength * 100) / 100,
    minWidth: Number.isFinite(minWidth) ? Math.round(minWidth * 1000) / 1000 : 0,
    layerCount: layers.length,
  }
}

/** 核验工程里已有布线（不依赖布线器输出），用于对比新布线是否真的更好。 */
export function verifyBoardModel(model) {
  const items = (model.pcb && model.pcb.items) || []
  const lines = items.filter((item) => item.t === 'line' && item.net)
  const vias = items.filter((item) => item.t === 'via' && item.net)
  const nets = new Set([...lines.map((line) => line.net), ...vias.map((via) => via.net)])
  const netMap = Object.fromEntries([...nets].map((net) => [sanitize(net), net]))
  const routing = {
    wires: lines.map((line) => ({ netName: sanitize(line.net), layer: line.layer, width: line.width, points: [{ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }] })),
    vias: vias.map((via) => ({ netName: sanitize(via.net), x: via.x, y: via.y })),
  }
  const copperLayers = ((model.board && model.board.layers) || []).filter((layer) => layer && layer.kind === 'copper').map((layer) => layer.name)
  return verifyRouting(routing, netMap, (model.pcb && model.pcb.pins) || [], copperLayers, items.filter((item) => item.t === 'pad'))
}

export async function routeProject(input) {
  const projectDir = path.resolve(input.projectDir)
  const boardPath = readProjectBoard(projectDir)
  const name = path.basename(boardPath, '.kicad_pcb')
  const routingDir = path.join(projectDir, 'routing')
  fs.mkdirSync(routingDir, { recursive: true })
  const dsn = buildDsn(input.model)
  const dsnPath = path.join(routingDir, name + '.dsn')
  fs.writeFileSync(dsnPath, dsn.text, 'utf8')
  const binary = await ensureFreerouting(input.logger)
  const pcbText = fs.readFileSync(boardPath, 'utf8')
  const baseline = verifyBoardModel(input.model)
  const netIds = parseNetTable(pcbText)
  const pinList = (input.model && input.model.pcb && input.model.pcb.pins) || []
  const passes = Math.max(1, Math.min(100, Number(input.passes) || 10))
  const strategies = input.compare
    ? [{ passes: Math.max(5, Math.min(20, passes)) }, { passes: Math.max(20, Math.min(60, passes * 3)) }]
    : [{ passes }]
  const runs = []
  for (let index = 0; index < strategies.length; index += 1) {
    const strategy = strategies[index]
    const sesPath = path.join(routingDir, name + (strategies.length > 1 ? '-s' + (index + 1) : '') + '.ses')
    const started = Date.now()
    const run = spawnSync(binary, ['-de', dsnPath, '-do', sesPath, '-l', 'en', '--router.autorouter.max_passes=' + strategy.passes], { encoding: 'utf8', timeout: 300000, maxBuffer: 32 * 1024 * 1024 })
    const durationMs = Date.now() - started
    if (!fs.existsSync(sesPath)) {
      runs.push({ passes: strategy.passes, ok: false, durationMs, error: '布线器没有产出结果', score: Infinity })
      continue
    }
    const parsed = parseSes(fs.readFileSync(sesPath, 'utf8'))
    const clip = clipRoutingToBoard(parsed, input.model && input.model.board && input.model.board.bbox)
    const routing = clip.routing
    const applied = applyRouting(pcbText, routing, { map: dsn.netMap, ids: netIds })
    const checked = verifyRouting(routing, dsn.netMap, pinList, dsn.layers || (input.model && input.model.board && input.model.board.layers || []).filter((layer) => layer && layer.kind === 'copper').map((layer) => layer.name), (input.model && input.model.pcb && input.model.pcb.items || []).filter((item) => item.t === 'pad'))
    runs.push({ passes: strategy.passes, ok: applied.segments > 0, durationMs, routing, applied, checked, sesPath, clip, score: scoreRouting(checked, routing, applied) })
  }
  const successful = runs.filter((item) => item.ok).sort((a, b) => a.score - b.score)
  if (!successful.length) throw new Error('布线器没有产出可回灌的走线')
  const best = successful[0]
  // 原布线如果更完整，就不要为了“更好看”牺牲连通性。
  const keepExisting = baseline.openPins > 0 && baseline.openPins < best.checked.openPins
  const backup = boardPath + '.autoroute.bak'
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, pcbText, 'utf8')
  if (!keepExisting) fs.writeFileSync(boardPath, best.applied.text, 'utf8')
  const reportLines = [
    '# ' + name + ' · 布线优化报告',
    '',
    '- 布线方式：开源自动布线器（GPL-3.0）',
    '- DSN 与 SES 文件在 routing/ 目录',
    '- 采用参数：' + best.passes + ' 轮优化；走线段 ' + best.applied.segments + '；过孔 ' + best.applied.vias + '；耗时 ' + (best.durationMs / 1000).toFixed(1) + ' 秒',
    '- 走线总长：' + best.checked.totalLength + ' mm；最小线宽：' + best.checked.minWidth + ' mm',
    '- 板框修剪：' + ((best.clip && best.clip.clippedWires) || 0) + ' 段越界走线已裁到板内，丢弃板外过孔 ' + ((best.clip && best.clip.droppedVias) || 0) + ' 个',
    keepExisting
      ? '- 本次未覆盖：原布线有 ' + baseline.openPins + ' 个引脚未连接，新布线有 ' + best.checked.openPins + ' 个；保留原布线更完整。'
      : '- 连通性检查：' + (best.checked.openPins === 0 ? '全部引脚已连接' : best.checked.openPins + ' 个引脚未连接（' + (best.checked.openNets ? best.checked.openNets.length : 0) + ' 个网络）'),
  ]
  if (best.checked.openPinsDetail && best.checked.openPinsDetail.length) {
    reportLines.push('', '## 未连通引脚', '', '| 网络 | 器件.引脚 | 层 | 坐标 |', '| --- | --- | --- | --- |')
    for (const pin of best.checked.openPinsDetail) reportLines.push('| ' + pin.net + ' | ' + pin.ref + '.' + pin.pin + ' | ' + pin.layer + ' | ' + pin.x + ', ' + pin.y + ' |')
  }
  const unroutedMatch = String((runs.find((item) => item === best) || {}).log || '').match(/final score: ([\d.]+) \((\d+) unrouted/)
  if (unroutedMatch) reportLines.push('- 布线器结果：未布线 ' + unroutedMatch[2] + ' 项，评分 ' + unroutedMatch[1])
  if (strategies.length > 1) {
    reportLines.push('', '## 参数对比（评分越低越好）')
    reportLines.push('', '| 优化轮数 | 连通未闭环 | 过孔 | 总长 mm | 评分 | 结果 |', '| --- | --- | --- | --- | --- | --- |')
    for (const item of runs) {
      if (!item.ok) { reportLines.push('| ' + item.passes + ' | - | - | - | - | 失败 |'); continue }
      reportLines.push('| ' + item.passes + ' | ' + item.checked.openPins + ' | ' + item.applied.vias + ' | ' + item.checked.totalLength + ' | ' + item.score.toFixed(1) + ' | ' + (item === best ? '采用' : '备选') + ' |')
    }
    reportLines.push('')
  }
  reportLines.push('边界：自动布线只处理几何连接，不做 ERC/DFM/阻抗/工艺校验；投板前需在 EDA 工具里复核。')
  const reportPath = path.join(routingDir, 'report.md')
  fs.writeFileSync(reportPath, reportLines.join('\n'), 'utf8')
  return {
    boardPath,
    dsnPath,
    sesPath: best.sesPath,
    reportPath,
    keptExisting: keepExisting,
    baseline: { openPins: baseline.openPins, openNets: baseline.openNets ? baseline.openNets.length : 0 },
    durationMs: runs.reduce((sum, item) => sum + (item.durationMs || 0), 0),
    segments: best.applied.segments,
    vias: best.applied.vias,
    wires: best.routing.wires.length,
    checked: best.checked,
    passes: best.passes,
    comparison: runs.map((item) => ({ passes: item.passes, ok: item.ok, durationMs: item.durationMs, score: item.score, checked: item.checked, segments: item.applied ? item.applied.segments : 0, vias: item.applied ? item.applied.vias : 0 })),
    backupPath: backup,
  }
}

export const ROUTE_DEFINITION = {
  name: 'pcb_route',
  description: '重新布线：用优化布线器重新规划 PCB 走线，让走线更规整、少绕路（比内置自动布线的结果更好看、更合理）。用户说“重新布线/优化走线/走线太乱”时使用；布完会做引脚连通性检查与线长/线宽统计。首次使用会自动下载约 23MB 的布线组件（不随插件分发，GPL-3.0）；失败时保留原有走线。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录或目录下 .kicad_pcb 路径；省略时要求工作区里只有一个生成的工程。' },
      passes: { type: 'number', description: '优化轮数（默认 10，越大越慢）。' },
      compare: { type: 'boolean', description: '是否用两组参数各布一次、按连通性/过孔/总长评分取最优；更慢但结果通常更好。' },
    },
    additionalProperties: false,
  },
}

/**
 * 工具入口：解析工程 → FreeRouting 布线 → 回灌并重新解析工程。
 */
export async function runRoute(args, runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法执行布线。')
  const raw = String((args && args.project) || '').trim()
  let projectDir = raw ? path.resolve(workspace, raw) : ''
  if (projectDir) {
    try {
      if (!fs.statSync(projectDir).isDirectory()) projectDir = path.dirname(projectDir)
    } catch (error) {
      throw new Error('找不到工程路径：' + raw)
    }
  } else {
    const pcbDir = path.join(workspace, 'pcb')
    const candidates = fs.existsSync(pcbDir)
      ? fs.readdirSync(pcbDir).map((name) => path.join(pcbDir, name)).filter((dir) => {
        try { return fs.statSync(dir).isDirectory() && fs.readdirSync(dir).some((file) => file.endsWith('.kicad_pcb')) } catch { return false }
      })
      : []
    if (candidates.length !== 1) throw new Error(candidates.length === 0 ? '工作区里没有可布线的 KiCad 工程。' : '工作区有多个工程，请在 project 参数里指定其一：' + candidates.map((dir) => path.basename(dir)).join('、'))
    projectDir = candidates[0]
  }
  const entries = fs.readdirSync(projectDir)
  const proFile = entries.find((file) => file.endsWith('.kicad_pro'))
  const pcbFile = entries.find((file) => file.endsWith('.kicad_pcb'))
  if (!pcbFile) throw new Error('工程目录里没有 .kicad_pcb')
  const target = resolveProjectTarget(projectDir, path.join(projectDir, proFile || pcbFile))
  const model = loadProjectModel(target, {})
  const started = Date.now()
  const result = await routeProject({ projectDir, model, passes: args && args.passes, compare: Boolean(args && args.compare), logger: runCtx && runCtx.logger })
  let after = null
  try { after = loadProjectModel(target, {}) } catch (error) { after = null }
  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const deliverables = [
    deliverableFile(path.join(projectDir, pcbFile), 'PCB（FreeRouting 布线，点击右侧预览）'),
    deliverableFile(result.reportPath, '布线优化报告'),
    deliverableFile(result.dsnPath, 'Specctra DSN'),
    deliverableFile(result.sesPath, 'Specctra SES'),
  ].filter(Boolean)
  const lines = [
    '## 重新布线完成：' + path.basename(projectDir),
    '',
    '- 走线段：' + result.segments + '；过孔：' + result.vias + '；耗时 ' + (result.durationMs / 1000).toFixed(1) + ' 秒',
  ]
  if (result.checked) {
    lines.push('- 走线总长 ' + result.checked.totalLength + ' mm / 最小线宽 ' + result.checked.minWidth + ' mm / ' + (result.checked.openPins === 0 ? '引脚全部连通' : result.checked.openPins + ' 个引脚未连通'))
    if (result.comparison && result.comparison.length > 1) {
      lines.push('- 参数对比：' + result.comparison.map((item) => item.passes + ' 轮→评分 ' + (Number.isFinite(item.score) ? item.score.toFixed(1) : '失败')).join('；') + '，采用 ' + result.passes + ' 轮')
    }
  }
  if (after) {
    lines.push('- 回读：走线 ' + after.board.stats.segments + ' 段 / 网络 ' + after.board.stats.nets + ' 个 / 走线总长 ' + after.board.stats.trackLengthMm + ' mm / 检查 ' + (after.checks && after.checks.summary ? after.checks.summary.error : 0) + ' error')
  }
  lines.push('- 报告：' + relative(result.reportPath))
  lines.push('', '边界：自动布线只处理几何连接，不做 ERC/DFM/阻抗/工艺校验；投板前仍需在 EDA 工具里复核。首次执行会自动下载约 23MB 的布线组件（GPL-3.0）。')
  return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables, deliverable: deliverables[0] }
}

function deliverableFile(file, description) {
  try {
    const stat = fs.statSync(file)
    return { id: 'pcb-route-' + Math.random().toString(36).slice(2, 8), name: path.basename(file), path: file, kind: 'other', size: stat.size, createdAt: Date.now(), description }
  } catch (error) {
    return null
  }
}