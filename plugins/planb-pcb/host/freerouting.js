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
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { parseKicadPcb } from './kicad-pcb.js'
import { atom, children, child, nodes, parseSexpr } from './sexpr.js'
import { checkCopper } from './copper-checks.js'
import { powerWidthFor } from './dfm-checks.js'
import { hasProtectedNets, measureRouting, simplifyGeneratedTracks } from './routing-quality.js'
import { aggregateChecks, loadProjectModel, resolveProjectTarget } from './model.js'

export { measureRouting }

const here = path.dirname(fileURLToPath(import.meta.url))
const runFile = promisify(execFile)

function routerEnvironment() {
  const names = ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR', 'PATH', 'LANG', 'LC_ALL']
  return Object.fromEntries(names.filter((key) => process.env[key]).map((key) => [key, process.env[key]]))
}

const FREEROUTING_VERSION = '2.6.0'
const RELEASE_BASE = 'https://github.com/freerouting/freerouting/releases/download/v' + FREEROUTING_VERSION
const SCALE = 1000
const DEFAULT_COPPER_LAYERS = ['F.Cu', 'B.Cu']

function cacheRoot() {
  const home = process.env.PLANB_HOME || path.join(os.homedir(), '.planb-dsh')
  return path.join(home, 'cache', 'freerouting')
}

/** 只探测本机已有布线运行时，不联网、不下载。 */
export function hasLocalRouter() {
  const asset = platformAsset()
  if (!asset) return false
  const dir = path.join(cacheRoot(), FREEROUTING_VERSION, process.platform + '-' + process.arch)
  const binary = path.join(dir, process.platform === 'win32' ? 'freerouting-cli.exe' : 'freerouting-cli')
  const bundled = path.join(here, '..', 'native', 'freerouting', asset)
  for (const file of [binary, bundled]) {
    try {
      const stat = fs.statSync(file)
      if (stat.isFile() && stat.size > 1024 * 1024) return true
    } catch {}
  }
  return false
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

// 同一缓存目录只允许一个会话准备运行时，防止另一个会话启动刚解压到一半的程序。
const pendingRouters = new Map()

export function ensureFreerouting(logger) {
  const root = cacheRoot()
  if (!pendingRouters.has(root)) {
    pendingRouters.set(root, prepareRouter(root, logger).finally(() => pendingRouters.delete(root)))
  }
  return pendingRouters.get(root)
}

async function prepareRouter(root, logger) {
  const asset = platformAsset()
  if (!asset) throw new Error('当前平台没有可用的布线组件')
  const dir = path.join(root, FREEROUTING_VERSION, process.platform + '-' + process.arch)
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
  await runFile('tar', ['-xf', archive, '-C', dir], { env: routerEnvironment(), timeout: 60000, windowsHide: true })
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

function dsnPad(pad) {
  const w = Number(pad.w) || 0.5
  const h = Number(pad.h) || w
  if (pad.shape === 'circle' || (pad.shape === 'oval' && w === h)) {
    return { ...pad, shape: 'circle', w: Math.max(w, h), h: Math.max(w, h) }
  }
  // 解析后的焊盘角度已经相对板面，不能再叠加封装角。DSN 元件以零度放置。
  const angle = Math.abs(pad.angle || 0) % 180
  if (!angle) return { ...pad, shape: 'rect', w, h }
  if (angle === 90) return { ...pad, shape: 'rect', w: h, h: w }
  // 斜放焊盘以轴对齐外包框避让，两侧各向外取整到 DSN 的 0.1 µm 网格。
  const sin = Math.sin(angle * Math.PI / 180)
  const cos = Math.abs(Math.cos(angle * Math.PI / 180))
  const enclose = (value) => Math.ceil(value * SCALE * 5) / (SCALE * 5)
  return { ...pad, shape: 'rect', w: enclose(w * cos + h * sin), h: enclose(h * cos + w * sin) }
}

function padKey(pad) {
  const w = pad.w.toFixed(4)
  const h = pad.h.toFixed(4)
  const kind = pad.shape
  const through = Number(pad.drill) > 0 ? 'tht' : 'smd'
  return kind + '_' + w + '_' + h + '_' + through + (through === 'smd' ? '_' + pad.layer : '')
}

function padstackLines(id, pad, copperLayers) {
  const w = pad.w * SCALE
  const h = pad.h * SCALE
  const through = Number(pad.drill) > 0
  const layers = through ? (copperLayers || DEFAULT_COPPER_LAYERS) : [String(pad.layer || 'F.Cu').startsWith('B.') ? 'B.Cu' : 'F.Cu']
  const lines = ['    (padstack ' + id]
  for (const layer of layers) {
    if (pad.shape === 'circle') lines.push('      (shape (circle ' + layer + ' ' + w.toFixed(3) + '))')
    else lines.push('      (shape (rect ' + layer + ' ' + (-w / 2).toFixed(3) + ' ' + (-h / 2).toFixed(3) + ' ' + (w / 2).toFixed(3) + ' ' + (h / 2).toFixed(3) + '))')
  }
  lines.push('      (attach off)')
  lines.push('    )')
  return lines.join('\n')
}

// 同网过孔也有吸锡风险。禁孔区与铜间距叠加，不能把额外的禁孔间距加在线路上。
function padObstacle(pad, layer, extraMm) {
  const shape = dsnPad(pad)
  const x = Number(pad.x) * SCALE, y = -Number(pad.y) * SCALE
  const half = (value) => (Math.max(value, Number(pad.drill) || 0) / 2 + extraMm) * SCALE
  const w = half(shape.w), h = half(shape.h)
  const coords = shape.shape === 'circle' ? [w * 2, x, y] : [x - w, y - h, x + w, y + h]
  return '(' + (shape.shape === 'circle' ? 'circle' : 'rect') + ' ' + layer + ' ' + coords.map((n) => n.toFixed(3)).join(' ') + ')'
}

/** 在焊盘图元里找与引脚坐标最近的焊盘，用于取尺寸/形状。 */
function padForPin(pin, pads) {
  let best = null
  let bestDistance = Infinity
  for (const pad of pads) {
    if (pad.ref !== pin.ref || String(pad.pin) !== String(pin.pin)) continue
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
  const rules = model.checks?.rules || {}
  const clearance = Math.ceil(Math.max(0.2, rules.minClearanceMm || 0, rules.minTracePadClearanceMm || 0) * SCALE)
  const width = Math.ceil(Math.max(0.25, rules.minTraceWidthMm || 0) * SCALE)
  const drill = Math.ceil(Math.max(0.4, rules.minDrillMm || 0) * SCALE)
  const diameter = Math.max(800, drill + Math.ceil(2 * (rules.minAnnularRingMm || 0.1) * SCALE))
  const viaId = '"Via[0-1]_' + diameter + ':' + drill + '_um"'
  const viaGuard = Math.max(0, (rules.minViaPadClearanceMm || 0.25) - clearance / SCALE)
  // 从板内求解，避免把越界路径裁断后当成有效连接。非矩形板仍需回读复核真实板边。
  const margin = Number.isFinite(options.margin) ? options.margin * SCALE : -Math.max(0, (rules.minEdgeClearanceMm || 0.3) * SCALE - clearance)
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
    // 位置与方向已经变换到板坐标，同一库封装的不同实例不能复用首个实例的偏移。
    if (imageByRef.has(ref)) throw new Error('位号重复，无法确定布线端点。' + ref)
    const imageKey = sanitize(footprint.libId || 'fp') + '_' + images.size
    if (!images.has(imageKey)) {
      const imageLines = ['    (image ' + imageKey]
      for (const [index, pin] of own.entries()) {
        const pad = dsnPad(padForPin(pin, pads))
        const id = sanitize(padKey(pad))
        if (!padstacks.has(id)) padstacks.set(id, padstackLines(id, pad, resolvedLayers))
        const dx = ((Number(pin.x) - Number(footprint.x)) * SCALE).toFixed(3)
        const dy = (-(Number(pin.y) - Number(footprint.y)) * SCALE).toFixed(3)
        // 同号焊盘也要保留各自的物理位置，避免把多个焊盘映为一个端点。
        imageLines.push('      (pin ' + id + ' ' + (index + 1) + ' ' + dx + ' ' + dy + ')')
      }
      imageLines.push('    )')
      images.set(imageKey, imageLines.join('\n'))
    }
    const component = 'C' + (imageByRef.size + 1)
    imageByRef.set(ref, { imageKey, component })
    for (const [index, pin] of own.entries()) {
      // 无网络焊盘不能从 network 段消失，否则布线器会把它当成空地。
      // 给它一个单脚哑网络，让布线器至少把它作为障碍物保留下来。
      const net = String(pin.net || '') || ('__KEEPOUT__' + ref + '_' + pin.pin)
      if (!netPads.has(net)) netPads.set(net, [])
      netPads.get(net).push(component + '-' + (index + 1))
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
  for (const pad of pads) {
    if (pad.plated === false || !pad.net) {
      for (const layer of resolvedLayers) out.push('    (keepout "" ' + padObstacle(pad, layer, viaGuard) + ')')
    } else {
      // 贯通孔焊盘在所有铜层都有铜环，贴片焊盘只保护自身层。
      const layer = resolvedLayers.includes(pad.layer) ? pad.layer : resolvedLayers[0]
      const obstacleLayers = pad.through || Number(pad.drill) > 0 ? resolvedLayers : [layer]
      for (const obstacleLayer of obstacleLayers) out.push('    (via_keepout "" ' + padObstacle(pad, obstacleLayer, viaGuard) + ')')
    }
  }
  out.push('    (via ' + viaId + ')')
  out.push('    (rule')
  out.push('      (width ' + width + ')')
  out.push('      (clearance ' + clearance + ')')
  out.push('    )')
  out.push('  )')
  out.push('  (placement')
  for (const footprint of footprints) {
    const ref = String(footprint.ref || '').trim()
    if (!imageByRef.has(ref)) continue
    const { imageKey, component } = imageByRef.get(ref)
    out.push('    (component ' + imageKey)
    out.push('      (place ' + component + ' ' + (Number(footprint.x) * SCALE).toFixed(3) + ' ' + (-Number(footprint.y) * SCALE).toFixed(3) + ' front 0)')
    out.push('    )')
  }
  out.push('  )')
  out.push('  (library')
  for (const text of images.values()) out.push(text)
  for (const text of padstacks.values()) out.push(text)
  out.push('    (padstack ' + viaId)
  for (const layer of resolvedLayers) out.push('      (shape (circle ' + layer + ' ' + diameter + '))')
  out.push('      (attach off)')
  out.push('    )')
  out.push('  )')
  out.push('  (network')
  // 符号替换后的网络名可能相同，编号才能保证中文、斜杠、空格等网络无损往返。
  const netMap = Object.fromEntries([...netPads.keys()].map((net, i) => ['N' + (i + 1), net]))
  for (const [id, net] of Object.entries(netMap)) out.push('    (net ' + id + ' (pins ' + netPads.get(net).join(' ') + '))')
  const classes = new Map()
  for (const [id, net] of Object.entries(netMap)) {
    const target = Math.max(width, Math.ceil(powerWidthFor(net) * SCALE))
    if (!classes.has(target)) classes.set(target, [])
    classes.get(target).push(id)
  }
  for (const [target, ids] of classes) {
    out.push('    (class width_' + target)
    for (const id of ids) out.push('      ' + id)
    out.push('      (circuit (use_via ' + viaId + '))')
    out.push('      (rule (width ' + target + ') (clearance ' + clearance + '))')
    out.push('    )')
  }
  out.push('  )')
  out.push('  (wiring')
  out.push('  )')
  out.push(')')
  return { text: out.join('\n'), netMap, layers: resolvedLayers }
}

/** 按 SES 自身声明的精度回读，未声明时沿用本插件的 DSN 单位。 */
export function parseSes(sesText) {
  const root = parseSexpr(sesText)
  const routes = child(root, 'routes')
  const network = child(routes, 'network_out')
  if (root.name !== 'session' || !network) throw new Error('SES 里没有 network_out 路由数据')
  const resolution = child(routes, 'resolution')
  const scale = resolution ? ({ um: 1000, mm: 1, mil: 1 / 0.0254, inch: 1 / 25.4 })[atom(resolution, 0)] * atom(resolution, 1) : 10000
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('SES 路由单位或精度无效。')
  function coordinate(n) {
    if (!Number.isFinite(n) || Math.abs(n / scale) > 100000) throw new Error('SES 坐标或尺寸无效。')
    return n / scale
  }
  const wires = []
  const vias = []
  for (const net of children(network, 'net')) {
    const netName = String(atom(net, 0) || '')
    for (const wire of children(net, 'wire')) {
      const paths = children(wire, 'path')
      if (!paths.length) throw new Error('SES 走线缺少可解析的路径。')
      for (const { items } of paths) {
        const [layer, value, ...coords] = items
        const width = coordinate(value)
        if (!layer || width <= 0 || coords.length < 4 || coords.length % 2) throw new Error('SES 走线层、线宽或折点无效。')
        const points = []
        for (let i = 0; i < coords.length; i += 2) points.push({ x: coordinate(coords[i]), y: -coordinate(coords[i + 1]) })
        wires.push({ netName, layer, width, points })
      }
    }
    for (const via of children(net, 'via')) {
      const [padstack, x, y] = via.items
      const match = /^Via\[0-1\]_(\d+):(\d+)_um$/.exec(padstack)
      if (!match) throw new Error('SES 含有未知过孔类型。')
      vias.push({ netName, x: coordinate(x), y: -coordinate(y), size: Number(match[1]) / 1000, drill: Number(match[2]) / 1000 })
    }
  }
  return { wires, vias }
}

function routingSource(pcbText) {
  const bom = pcbText.startsWith('\uFEFF') ? 1 : 0
  const parts = []
  let previous = 0
  const root = parseSexpr(pcbText, null, (node, start, end, depth) => {
    if (depth !== 1 || !['segment', 'via'].includes(node.name)) return
    if (node.items.includes('locked') || (child(node, 'locked') && atom(child(node, 'locked'), 0) !== 'no')) {
      throw new Error('板上存在锁定走线或过孔，请在原生编辑器中处理。')
    }
    // 自动重布线只生成贯通孔，即使焊盘连通性不变，也不能丢失原有的钻孔层对。
    if (node.name === 'via') {
      const spans = children(node, 'layers')
      const layers = spans[0]?.items
      if (spans.length !== 1 || layers.length !== 2 || !layers.includes('F.Cu') || !layers.includes('B.Cu') ||
          node.items.some((item) => typeof item === 'string' && item !== 'through') || child(node, 'padstack') ||
          atom(child(node, 'remove_unused_layers'), 0) === 'yes') {
        throw new Error('自动重布线只能替换普通贯通孔。板上存在盲孔、埋孔、微孔或特殊孔叠层，请使用手工补线。')
      }
    }
    parts.push(pcbText.slice(previous, start + bom))
    previous = end + bom
  })
  if (root.name !== 'kicad_pcb') throw new Error('kicad_pcb 结构不完整。')
  const close = pcbText.lastIndexOf(')')
  parts.push(pcbText.slice(previous, close))
  const layers = new Set(nodes(child(root, 'layers')).map((layer) => atom(layer, 0)).filter((name) => name?.endsWith?.('.Cu')))
  const refs = new Map(), numbers = new Set()
  for (const net of children(root, 'net')) {
    const [id, name] = net.items
    if (id === 0 && name === '') continue
    if (!Number.isSafeInteger(id) || id <= 0 || !name || refs.has(name) || numbers.has(id)) throw new Error('网络编号或名称重复、无效。')
    refs.set(name, id)
    numbers.add(id)
  }
  if (!refs.size) {
    for (const footprint of children(root, 'footprint')) for (const pad of children(footprint, 'pad')) {
      const name = atom(child(pad, 'net'), 0)
      if (typeof name === 'string' && name) refs.set(name, JSON.stringify(name))
    }
  }
  const key = atom(child(root, 'version'), 0) < 20240101 ? 'tstamp' : 'uuid'
  return { prefix: parts.join(''), suffix: pcbText.slice(close), key, layers, refs }
}

// 在最终写入精度上收缩度为二的共线节点。分岔、换层、变线宽及折返均保留。
function compactTracks(routing) {
  const tracks = new Set(), joints = new Map()
  const point = (p) => [Math.round(p.x * 10000), Math.round(p.y * 10000)]
  const viaPoints = new Set(routing.vias.map((via) => point(via).join()))
  for (const { netName, layer, width, points } of routing.wires) {
    for (let i = 1; i < points.length; i++) {
      const a = point(points[i - 1]), b = point(points[i])
      if (a[0] === b[0] && a[1] === b[1]) continue
      const track = { netName, layer, width, ends: [a, b] }
      tracks.add(track)
      for (const [end, xy] of track.ends.entries()) {
        if (viaPoints.has(xy.join())) continue
        const key = JSON.stringify([netName, layer, ...xy])
        if (!joints.has(key)) joints.set(key, [])
        joints.get(key).push({ track, end })
      }
    }
  }
  for (const joint of joints.values()) {
    if (joint.length !== 2) continue
    const [first, second] = joint
    const left = first.track, right = second.track
    if (left === right || left.width !== right.width) continue
    const [x, y] = left.ends[first.end]
    const [ax, ay] = left.ends[1 - first.end], [bx, by] = right.ends[1 - second.end]
    if ((ax - x) * (by - y) !== (ay - y) * (bx - x) || (ax - x) * (bx - x) + (ay - y) * (by - y) >= 0) continue
    const far = right.ends[1 - second.end]
    left.ends[first.end] = far
    tracks.delete(right)
    const other = joints.get(JSON.stringify([right.netName, right.layer, ...far]))
    if (other?.length === 2) other[other.findIndex((e) => e.track === right)] = first
  }
  return tracks
}

/** 只替换板根节点下的走线和过孔，保留同一行的其他图元、字符串和未知属性。 */
export function applyRouting(pcbText, routing, { map } = {}, source = routingSource(pcbText)) {
  const { prefix, suffix, key, layers, refs } = source
  function netRef(name) {
    const original = map ? (Object.hasOwn(map, name) ? map[name] : null) : name
    if (!refs.has(original)) throw new Error('布线结果含有未知网络。' + name)
    return refs.get(original)
  }
  const insert = []
  for (const wire of compactTracks(routing)) {
    const id = netRef(wire.netName)
    if (!layers.has(wire.layer)) throw new Error('布线结果含有未知铜层。' + wire.layer)
    const [a, b] = wire.ends.map((point) => point.map((n) => (n / 10000).toFixed(4)).join(' '))
    insert.push('  (segment (start ' + a + ') (end ' + b + ') (width ' + wire.width.toFixed(4) + ') (layer ' + JSON.stringify(wire.layer) + ') (net ' + id + ') (' + key + ' ' + crypto.randomUUID() + '))')
  }
  const segments = insert.length
  if (!segments) throw new Error('布线器未返回有效走线，保留原板。')
  for (const via of routing.vias) {
    const id = netRef(via.netName)
    if (!(via.size > via.drill && via.drill > 0)) throw new Error('布线结果含有无效过孔。')
    insert.push('  (via (at ' + via.x.toFixed(4) + ' ' + via.y.toFixed(4) + ') (size ' + via.size.toFixed(4) + ') (drill ' + via.drill.toFixed(4) + ') (layers "F.Cu" "B.Cu") (net ' + id + ') (' + key + ' ' + crypto.randomUUID() + '))')
  }
  const text = prefix + '\n' + insert.join('\n') + '\n' + suffix
  if (Buffer.byteLength(text) > 32 * 1024 * 1024) throw new Error('布线回灌后板文件超过 32 MB。')
  return { text, segments, vias: insert.length - segments }
}

function assertBoard(file, revision) {
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.size > 32 * 1024 * 1024) throw new Error('自动布线需要普通板文件。')
  const source = fs.readFileSync(file, 'utf8')
  if (crypto.createHash('sha256').update(source).digest('hex') !== revision) throw new Error('源板已变化，请重新加载后再布线。')
  return source
}

function connectivity(model) {
  const roots = new Map()
  const groups = new Map()
  const { coverage } = checkCopper(model, model.checks?.rules, (pad, id) => {
    roots.set(pad, id)
    if (!groups.has(pad.net)) groups.set(pad.net, new Map())
    const net = groups.get(pad.net)
    if (!net.has(id)) net.set(id, [])
    net.get(id).push(pad)
  })
  if (!coverage.complete) throw new Error('铜层检查不完整，无法确认原有连接。')
  const pads = model.pcb.items.filter((pad) => pad.t === 'pad' && pad.net && pad.plated !== false)
  if (roots.size !== pads.length) throw new Error('焊盘网络检查不完整。')
  return { pads, roots, groups }
}

export function verifyBoardModel(model, state = connectivity(model)) {
  const openNets = [], openPinsDetail = []
  let openPins = 0
  for (const [net, groups] of state.groups) {
    if (groups.size < 2) continue
    openNets.push(net)
    const ordered = [...groups.values()].sort((a, b) => b.length - a.length)
    for (const group of ordered.slice(1)) {
      openPins += group.length
      for (const { ref, pin, layer, x, y } of group) {
        if (openPinsDetail.length >= 40) break
        openPinsDetail.push({ net, ref, pin, layer, x, y, reason: 'disconnected' })
      }
    }
  }
  let minWidth = Infinity
  const quality = measureRouting(model)
  for (const item of model.pcb.items) {
    if (item.net && (item.t === 'line' || item.t === 'arc')) minWidth = Math.min(minWidth, item.width)
  }
  const findings = model.checks?.items || []
  return {
    ...quality,
    openPins, openNets, openPinsDetail,
    errors: findings.filter((i) => i.level === 'error' && i.rule !== 'net-open').length,
    viaPad: findings.filter((i) => ['via-pad-solder-wicking', 'via-in-pad'].includes(i.rule)).length,
    copperWarnings: findings.filter((i) => i.level === 'warn' && (i.id === 'thin-track' ||
      ['power-trace-width', 'trace-pad-solder-clearance', 'module-copper-under-body'].includes(i.rule))).length,
    fragmented: quality.fragmented || findings.some((i) => i.id === 'layout-routing-complexity'),
    segments: model.board.stats.segments,
    vias: model.board.stats.vias,
    totalLength: model.board.stats.trackLengthMm,
    minWidth: Number.isFinite(minWidth) ? minWidth : 0,
    layerCount: model.board.copperLayerCount,
  }
}

// 原来连通的一组焊盘只能整体保留或并入大组。仅核对飞线条数会遗漏同网断点的转移。
export function reviewReplacement(model, applied, before = connectivity(model)) {
  const parsed = parseKicadPcb(applied.text)
  if (parsed.board.stats.segments !== applied.segments || parsed.board.stats.vias !== applied.vias ||
      model.board.stats.pads !== parsed.board.stats.pads || parsed.warnings?.some((w) => /跳过|网络记录重复/.test(w))) {
    throw new Error('自动布线回读的焊盘、走线或过孔数量不一致，原板未修改。')
  }
  for (const item of parsed.pcb.items) if (item.t === 'via') item.draftVia = true
  const candidate = { ...model, ...parsed }
  const checks = aggregateChecks(candidate, model.checks.rules)
  candidate.checks = checks
  if (!checks.coverage.complete) throw new Error('板框或铜层检查不完整，不能回灌自动布线。')
  // 已存在的连接器返修空间错误与布线无关。允许修复铜层，保留该错误并阻止交付。
  const fixed = new Set(model.checks.items.filter((i) => i.level === 'error' && i.rule === 'connector-rework-clearance').map((i) => JSON.stringify(i)))
  const error = checks.items.find((i) => i.level === 'error' && i.rule !== 'net-open' && !fixed.has(JSON.stringify(i)))
  if (error) throw new Error('候选布线未通过检查。' + error.detail)
  const after = connectivity(candidate)
  const merged = new Map()
  if (before.pads.length !== after.pads.length) throw new Error('回灌前后焊盘数量不一致。')
  for (const [i, pad] of before.pads.entries()) {
    const next = after.pads[i]
    if (['ref', 'pin', 'net', 'layer', 'x', 'y'].some((key) => next[key] !== pad[key])) throw new Error('回灌前后焊盘信息不一致。')
    const from = before.roots.get(pad), to = after.roots.get(next)
    if (merged.has(from) && merged.get(from) !== to) throw new Error('候选布线新增断点，保留原板。网络 ' + pad.net)
    merged.set(from, to)
  }
  return verifyBoardModel(candidate, after)
}

function scoreRouting(checked) {
  return checked.vias * 5 + checked.totalLength * 0.5 + checked.segments + checked.shortSegments * 2 +
    (checked.oblique || 0) + (checked.detourMm || 0) + (checked.excessiveVias || 0) * 8
}

// 连通性与工艺问题逐项排序，不能让长板减少的线长抵消一个未接引脚。
export function compareRouting(a, b) {
  return a.errors - b.errors || a.openPins - b.openPins || a.openNets.length - b.openNets.length ||
    a.viaPad - b.viaPad || a.copperWarnings - b.copperWarnings || Number(a.fragmented) - Number(b.fragmented) ||
    scoreRouting(a) - scoreRouting(b)
}

// 自动重布只能用于没有既定等长、差分、铺铜或特殊孔约束的新板。显式重布仍单独检查源文件。
export function canAutoRoute(model) {
  if (!model?.project?.boardFile || !model.checks?.coverage?.complete || !model.pcb?.items ||
      model.project.warnings?.some((w) => /^PCB .*跳过|^PCB net：网络记录重复/.test(w)) ||
      hasProtectedNets(model) || fs.existsSync(model.project.boardFile.replace(/\.kicad_pcb$/i, '.kicad_dru'))) return false
  return !model.pcb.items.some((item) => {
    if (item.t === 'pad') return item.plated !== false && !item.net?.trim()
    if (item.t === 'via') return item.viaType !== 'through' || !item.net?.trim()
    if (item.t === 'zone') return true
    if (!item.layer?.endsWith('.Cu')) return false
    return item.t !== 'line' || !item.net?.trim()
  })
}

function simplifiedCandidate(model, pcbText, source, state, before) {
  const routing = simplifyGeneratedTracks(model, powerWidthFor)
  if (!routing) return null
  try {
    const applied = applyRouting(pcbText, routing, {}, source)
    const checked = reviewReplacement(model, applied, state)
    if (checked.viaPad > before.viaPad || checked.copperWarnings > before.copperWarnings ||
        checked.totalLength > before.totalLength + 0.001 || compareRouting(checked, before) >= 0) return null
    return { applied, checked }
  } catch {
    // 接在走线中段的焊盘或分支可能不在端点图中。回读发现断线或间距违规时整批放弃。
    return null
  }
}

// 仅供本次生成的新板使用。保持原始文件不动，调用方写入选定方案后还需重新验收。
export function cleanGeneratedRouting(model) {
  if (!canAutoRoute(model) || !model.board.stats.segments) return null
  const pcbText = assertBoard(model.project.boardFile, model.project.boardRevision)
  let source
  try {
    source = routingSource(pcbText)
  } catch {
    return null
  }
  const state = connectivity(model)
  const before = verifyBoardModel(model, state)
  const result = simplifiedCandidate(model, pcbText, source, state, before)
  return result ? { text: result.applied.text, checked: result.checked, before } : null
}

export async function routeProject(input) {
  const projectDir = path.resolve(input.projectDir)
  const boardPath = input.model?.project?.boardFile
  if (!boardPath || path.dirname(boardPath) !== projectDir || !/\.kicad_pcb$/i.test(boardPath)) throw new Error('需要指定可解析的 KiCad 板。')
  const revision = input.model.project.boardRevision
  const pcbText = assertBoard(boardPath, revision)
  const source = routingSource(pcbText)
  if (!input.model.checks.coverage.complete || input.model.project.warnings.some((w) => /^PCB .*跳过|^PCB net：网络记录重复/.test(w))) {
    throw new Error('源板检查不完整，无法安全替换走线。')
  }
  const unassigned = (input.model.pcb.items || []).filter((item) => item && item.t === 'pad' && item.plated !== false && !String(item.net || '').trim())
  if (unassigned.length) {
    const refs = [...new Set(unassigned.map((pad) => String(pad.ref || '')).filter(Boolean))]
    throw new Error('板上有 ' + unassigned.length + ' 个铜焊盘没有网络（' + (refs.slice(0, 8).join('、') || '未知位号') + '）。请先在原理图中连接、标记 no-connect 或改为非镀孔，再自动布线；否则布线器会把这些焊盘当空地穿线，产生短路。')
  }
  const before = connectivity(input.model)
  const baseline = verifyBoardModel(input.model, before)
  const name = path.basename(boardPath, '.kicad_pcb')
  const parent = path.join(projectDir, 'routing')
  fs.mkdirSync(parent, { recursive: true })
  if (!fs.lstatSync(parent).isDirectory()) throw new Error('布线目录不能为链接。')
  const routingDir = fs.mkdtempSync(path.join(parent, 'run-'))
  const dsn = buildDsn(input.model)
  const dsnPath = path.join(routingDir, name + '.dsn')
  fs.writeFileSync(dsnPath, dsn.text, 'utf8')
  const binary = await ensureFreerouting(input.logger)
  const passes = Math.max(1, Math.min(100, Number(input.passes) || 10))
  const strategies = [
    { passes: input.compare ? Math.max(5, Math.min(20, passes)) : passes, fanout: true },
    { passes: Math.max(20, Math.min(60, passes * 3)), fanout: false },
  ]
  const runs = []
  for (let index = 0; index < strategies.length; index += 1) {
    if (index && !input.compare) {
      const first = runs[0]
      if (first.durationMs >= 300000 || (first.ok && !first.checked.openPins && !first.checked.viaPad &&
        !first.checked.copperWarnings && !first.checked.fragmented && !first.checked.needsOptimization)) break
    }
    const strategy = strategies[index]
    const sesPath = path.join(routingDir, name + '-s' + (index + 1) + '.ses')
    const started = Date.now()
    // 多轮优化可能持续数分钟，等待期间仍允许宿主响应预览、检查和其他会话。
    try {
      await runFile(binary, ['-de', dsnPath, '-do', sesPath, '-l', 'en',
        '--router.autorouter.max_passes=' + strategy.passes, '--router.fanout.enabled=' + strategy.fanout,
        '--router.optimizer.item_selection_strategy=' + (strategy.fanout ? 'prioritized' : 'sequential')],
      { cwd: routingDir, env: routerEnvironment(), timeout: 300000, maxBuffer: 32 * 1024 * 1024, windowsHide: true })
    } catch (error) {
      runs.push({ passes: strategy.passes, ok: false, durationMs: Date.now() - started,
        error: error.killed ? '布线器运行超时' : '布线器未正常完成，请检查运行时。', score: Infinity })
      continue
    }
    const durationMs = Date.now() - started
    if (!fs.lstatSync(sesPath, { throwIfNoEntry: false })?.isFile()) {
      runs.push({ passes: strategy.passes, ok: false, durationMs, error: '布线器没有产出结果', score: Infinity })
      continue
    }
    try {
      const parsed = parseSes(fs.readFileSync(sesPath, 'utf8'))
      // 单脚哑网络只用于让布线器识别无网络焊盘，不能回灌成真实铜线。
      const dummyNet = (name) => String(dsn.netMap[name] || name).startsWith('__KEEPOUT__')
      parsed.wires = parsed.wires.filter((wire) => !dummyNet(wire.netName))
      parsed.vias = parsed.vias.filter((via) => !dummyNet(via.netName))
      const clip = clipRoutingToBoard(parsed, input.model.board.bbox)
      const routing = clip.routing
      let applied = applyRouting(pcbText, routing, { map: dsn.netMap }, source)
      let checked = reviewReplacement(input.model, applied, before)
      const candidate = { ...input.model, ...parseKicadPcb(applied.text) }
      const simplified = canAutoRoute(candidate) && simplifiedCandidate(candidate, pcbText, source, connectivity(candidate), checked)
      if (simplified) {
        applied = simplified.applied
        checked = simplified.checked
      }
      runs.push({ passes: strategy.passes, ok: true, durationMs, applied, checked, simplified: Boolean(simplified), sesPath, clip, score: scoreRouting(checked) })
    } catch (error) {
      runs.push({ passes: strategy.passes, ok: false, durationMs, error: error.message, score: Infinity })
    }
  }
  const successful = runs.filter((item) => item.ok).sort((a, b) => compareRouting(a.checked, b.checked))
  if (!successful.length) throw new Error(runs.find((item) => item.error)?.error || '布线器没有产出可回灌的走线')
  const best = successful[0]
  const keepExisting = compareRouting(baseline, best.checked) <= 0
  const final = keepExisting ? baseline : best.checked
  const blocked = Boolean(final.errors || final.openPins)
  const backup = path.join(routingDir, path.basename(boardPath) + '.autoroute.bak')
  assertBoard(boardPath, revision)
  fs.writeFileSync(backup, pcbText, { flag: 'wx' })
  if (!keepExisting) {
    const temp = path.join(routingDir, 'candidate.tmp')
    fs.writeFileSync(temp, best.applied.text, { flag: 'wx', mode: fs.statSync(boardPath).mode })
    assertBoard(boardPath, revision)
    fs.renameSync(temp, boardPath)
  }
  const reportLines = [
    '# ' + name + ' · 布线优化报告',
    '',
    keepExisting ? '- 保留原布线，候选方案未改善综合结果。' : '- 已采用 ' + best.passes + ' 轮优化的布线方案。',
    '- 走线 ' + baseline.segments + ' → ' + final.segments + ' 段，过孔 ' + baseline.vias + ' → ' + final.vias + ' 个，过孔贴盘 ' + baseline.viaPad + ' → ' + final.viaPad + ' 处。',
    '- 走线总长 ' + final.totalLength + ' mm，最小线宽 ' + final.minWidth + ' mm，短于线宽的线段 ' + final.shortSegments + ' 段。',
    '- 非水平、垂直或 45° 的直线段 ' + baseline.oblique + ' → ' + final.oblique + ' 段。疑似绕行的两端网络 ' + baseline.detours + ' → ' + final.detours + ' 个，使用至少 4 个过孔的两端网络 ' + final.excessiveVias + ' 个。',
    '- 连接检查发现 ' + final.openPins + ' 个未连通引脚，涉及 ' + final.openNets.length + ' 个网络。',
    '- 线宽、走线到焊盘净距与射频模组下方走线警告合计 ' + final.copperWarnings + ' 项，其他检查错误 ' + final.errors + ' 项。',
  ]
  if (final.detours) {
    reportLines.push('- 以下两端网络的线长超过焊盘中心距两倍且多出 8 mm 以上。请结合障碍物和等长要求复核。')
    for (const row of final.worstDetours) reportLines.push('- ' + row.net + ' 走线 ' + row.lengthMm + ' mm，焊盘中心距 ' + row.directMm + ' mm，' + row.viaCount + ' 个过孔。')
  }
  if (blocked) {
    reportLines.push('- 仍存在错误或未连接引脚，禁止投板。请修复后重新检查。')
    for (const issue of input.model.checks.items) {
      if (issue.rule === 'connector-rework-clearance' && issue.level === 'error') reportLines.push('- ' + issue.detail)
    }
  }
  if (!keepExisting && (best.clip.clippedWires || best.clip.droppedVias)) {
    reportLines.push('- 裁剪越界走线 ' + best.clip.clippedWires + ' 段，丢弃板外过孔 ' + best.clip.droppedVias + ' 个。')
  }
  if (!keepExisting && best.simplified) reportLines.push('- 已在原始布线结果上整理走线与线宽，经回读复核未拆分原有连接。')
  if (final.openPinsDetail.length) {
    reportLines.push('', '## 未连通引脚', '', '| 网络 | 器件.引脚 | 层 | 坐标 |', '| --- | --- | --- | --- |')
    for (const pin of final.openPinsDetail) reportLines.push('| ' + pin.net + ' | ' + pin.ref + '.' + pin.pin + ' | ' + pin.layer + ' | ' + pin.x + ', ' + pin.y + ' |')
  }
  if (runs.length > 1 || keepExisting) {
    reportLines.push('', '## 候选方案对比', '', '先复核连接、焊盘间距、电源线宽和碎段告警，再比较过孔、绕行、线长和折线数量。')
    reportLines.push('', '| 优化轮数 | 未连引脚 | 过孔贴盘 | 线段 | 过孔 | 总长 mm | 结果 |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const item of runs) {
      if (!item.ok) { reportLines.push('| ' + item.passes + ' | - | - | - | - | - | 失败 |'); continue }
      reportLines.push('| ' + item.passes + ' | ' + item.checked.openPins + ' | ' + item.checked.viaPad + ' | ' + item.applied.segments + ' | ' + item.applied.vias + ' | ' + item.checked.totalLength + ' | ' + (!keepExisting && item === best ? '采用' : '备选') + ' |')
    }
    reportLines.push('')
  }
  reportLines.push('自动布线仅复核板级几何和部分工艺规则。投板前仍需核对原生 ERC、DRC、载流能力、阻抗和板厂工艺。')
  const reportPath = path.join(routingDir, '布线优化报告.md')
  fs.writeFileSync(reportPath, reportLines.join('\n'), 'utf8')
  return {
    boardPath,
    dsnPath,
    sesPath: best.sesPath,
    reportPath,
    blocked,
    keptExisting: keepExisting,
    baseline: { openPins: baseline.openPins, openNets: baseline.openNets ? baseline.openNets.length : 0 },
    durationMs: runs.reduce((sum, item) => sum + (item.durationMs || 0), 0),
    segments: final.segments,
    vias: final.vias,
    wires: final.segments,
    checked: final,
    passes: keepExisting ? 0 : best.passes,
    comparison: runs.map((item) => ({ passes: item.passes, ok: item.ok, durationMs: item.durationMs, score: item.score, checked: item.checked, segments: item.applied ? item.applied.segments : 0, vias: item.applied ? item.applied.vias : 0 })),
    backupPath: backup,
  }
}

export const ROUTE_DEFINITION = {
  name: 'pcb_route',
  description: '重新规划 PCB 走线，按装配规则保护焊盘，比较连接、工艺警告和布线长度，输出布线优化报告。候选方案未改善或失败时保留原布线。首次使用会自动准备布线组件。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录或目录下 .kicad_pcb 路径；省略时要求工作区里只有一个生成的工程。' },
      passes: { type: 'number', description: '优化轮数（默认 10，越大越慢）。' },
      compare: { type: 'boolean', description: '是否始终对比两种布线策略。默认仅在第一种策略失败或仍有断线、过孔贴盘、碎段告警时重试。' },
    },
    additionalProperties: false,
  },
}

/**
 * 工具入口：解析工程 → FreeRouting 布线 → 回灌并重新解析工程。
 */
export async function runRoute(args, runCtx, settings = {}) {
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
    if (candidates.length !== 1) throw new Error(candidates.length === 0 ? '工作区里没有可布线的 KiCad 工程。' : '工作区有多个工程，请指定要布线的工程：' + candidates.map((dir) => path.basename(dir)).join('、'))
    projectDir = candidates[0]
  }
  const relativeDir = path.relative(fs.realpathSync(workspace), fs.realpathSync(projectDir))
  if (path.isAbsolute(relativeDir) || relativeDir === '..' || relativeDir.startsWith('..' + path.sep)) throw new Error('自动布线工程越出工作区。')
  const exact = raw && !fs.statSync(path.resolve(workspace, raw)).isDirectory()
  const boards = fs.readdirSync(projectDir).filter((name) => /\.kicad_pcb$/i.test(name))
  if (!exact && boards.length !== 1) throw new Error('请指定唯一的 KiCad 板文件。')
  const target = resolveProjectTarget(projectDir, exact ? path.resolve(workspace, raw) : boards[0])
  const model = loadProjectModel(target, settings)
  const pcbFile = path.basename(model.project.boardFile || '')
  const started = Date.now()
  const result = await routeProject({ projectDir, model, passes: args && args.passes, compare: Boolean(args && args.compare), logger: runCtx && runCtx.logger })
  let after = null
  try { after = loadProjectModel(target, settings) } catch (error) { after = null }
  let acceptance = null
  if (after?.project?.schematicRoot) {
    try {
      const module = await import('./acceptance.js')
      acceptance = await module.inspectProject(after, {
        workspace,
        dir: projectDir,
        strict: Boolean(settings.strict || (args && args.strict === true)),
      })
    } catch (error) {
      acceptance = { accepted: false, blockers: ['最终 ERC/DRC 验收未完成：' + error.message] }
    }
  }
  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const blocked = result.blocked || !after || Boolean(after.checks.summary.error) || Boolean(acceptance && !acceptance.accepted)
  const deliverables = [
    !blocked && deliverableFile(path.join(projectDir, pcbFile), result.keptExisting ? 'PCB 布局（保留原布线）' : 'PCB 布局（点击右侧预览）'),
    deliverableFile(result.reportPath, '布线优化报告'),
  ].filter(Boolean)
  const lines = [
    (result.keptExisting ? '## 保留原布线 · ' : '## 重新布线结果 · ') + path.basename(projectDir),
    '',
    '- 走线段：' + result.segments + '；过孔：' + result.vias + '；耗时 ' + (result.durationMs / 1000).toFixed(1) + ' 秒',
  ]
  if (result.checked) {
    lines.push('- 走线总长 ' + result.checked.totalLength + ' mm / 最小线宽 ' + result.checked.minWidth + ' mm / ' + (result.checked.openPins === 0 ? '引脚全部连通' : result.checked.openPins + ' 个引脚未连通'))
    if (result.comparison && result.comparison.length > 1) {
      lines.push('- ' + result.comparison.length + ' 组方案已对比，' + (result.keptExisting ? '保留原板。' : '采用 ' + result.passes + ' 轮的方案。'))
    }
  }
  if (after) {
    lines.push('- 回读：走线 ' + after.board.stats.segments + ' 段 / 网络 ' + after.board.stats.nets + ' 个 / 走线总长 ' + after.board.stats.trackLengthMm + ' mm / 检查错误 ' + (after.checks && after.checks.summary ? after.checks.summary.error : 0) + ' 项')
  }
  if (blocked) lines.push('- ' + (after ? '仍存在检查错误或未连接引脚。请参考报告修复后复检，禁止投板。' : '板文件回读失败，禁止投板。请检查文件后重新运行。'))
  if (acceptance && acceptance.blockers.length) {
    for (const blocker of acceptance.blockers.slice(0, 8)) lines.push('- 验收阻断：' + blocker)
  }
  lines.push('- 报告：' + relative(result.reportPath))
  lines.push('', '投板前仍需复核原生 ERC、DRC、载流能力、阻抗和板厂工艺。')
  return { ok: !blocked, output: lines.join('\n'), durationMs: Date.now() - started, deliverables, deliverable: deliverables[0] }
}

function deliverableFile(file, description) {
  try {
    const stat = fs.statSync(file)
    return { id: 'pcb-route-' + Math.random().toString(36).slice(2, 8), name: path.basename(file), path: file, kind: 'other', size: stat.size, createdAt: Date.now(), description }
  } catch (error) {
    return null
  }
}
