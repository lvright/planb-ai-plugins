// PCB 2D 快照与改前/改后对比：输出 SVG/PNG、指标 JSON 和自检对比报告。
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  CANVAS_BG, EDGE_COLOR, PAD_COLOR, SILK_COLOR, VIA_COLOR,
  kindOfLayerName, layerColor, netColor,
} from '../client/render/layer-style.js'

const SNAPSHOT_SCHEMA = 'planb-pcb/snapshot@1'
const DEFAULT_WIDTH = 1200
const PIXEL_THRESHOLD = 16
const METRIC_KEYS = ['errors', 'warnings', 'info', 'airwires', 'segments', 'vias', 'zones', 'footprints', 'nets', 'pads', 'trackLengthMm']

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]))
}

function safeLabel(value, fallback = '快照') {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 60)
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round((Number(value) || 0) * factor) / factor
}

function arcPath(item) {
  const { sx, sy, mx, my, ex, ey } = item
  if (![sx, sy, mx, my, ex, ey].every(Number.isFinite)) return ''
  const denominator = 2 * (sx * (my - ey) + mx * (ey - sy) + ex * (sy - my))
  if (Math.abs(denominator) < 1e-9) return 'M ' + sx + ' ' + sy + ' L ' + mx + ' ' + my + ' L ' + ex + ' ' + ey
  const s2 = sx * sx + sy * sy
  const m2 = mx * mx + my * my
  const e2 = ex * ex + ey * ey
  const cx = (s2 * (my - ey) + m2 * (ey - sy) + e2 * (sy - my)) / denominator
  const cy = (s2 * (ex - mx) + m2 * (sx - ex) + e2 * (mx - sx)) / denominator
  const radius = Math.hypot(sx - cx, sy - cy)
  const tau = Math.PI * 2
  const norm = (angle) => ((angle % tau) + tau) % tau
  const startAngle = Math.atan2(sy - cy, sx - cx)
  const midAngle = Math.atan2(my - cy, mx - cx)
  const endAngle = Math.atan2(ey - cy, ex - cx)
  const midDelta = norm(midAngle - startAngle)
  const endDelta = norm(endAngle - startAngle)
  let sweep = 1
  let largeArc = endDelta > Math.PI ? 1 : 0
  if (endDelta < 1e-9) return 'M ' + sx + ' ' + sy + ' L ' + mx + ' ' + my + ' L ' + ex + ' ' + ey
  if (midDelta > endDelta) { sweep = 0; largeArc = endDelta > Math.PI ? 1 : 0 }
  return 'M ' + sx + ' ' + sy + ' A ' + radius + ' ' + radius + ' 0 ' + largeArc + ' ' + sweep + ' ' + ex + ' ' + ey
}

function pointString(points) {
  if (!Array.isArray(points)) return ''
  return points.map((point) => Array.isArray(point) ? point[0] + ',' + point[1] : (point.x + ',' + point.y)).join(' ')
}

function zonePath(item) {
  const contours = [pointString(item.points), ...(item.holes || []).map(pointString)].filter(Boolean)
  return contours.length ? contours.map((points) => 'M' + points + 'Z').join(' ') : ''
}

function snapshotMetrics(model) {
  const summary = (model.checks && model.checks.summary) || {}
  const stats = (model.board && model.board.stats) || {}
  const rules = {}
  for (const item of (model.checks && model.checks.items) || []) {
    const key = item.rule || item.title || 'other'
    rules[key] = (rules[key] || 0) + 1
  }
  return {
    errors: summary.error || 0,
    warnings: summary.warn || 0,
    info: summary.info || 0,
    airwires: (model.checks && model.checks.airwires && model.checks.airwires.length) || 0,
    segments: stats.segments || 0,
    vias: stats.vias || 0,
    zones: stats.zones || 0,
    footprints: stats.footprints || 0,
    nets: stats.nets || 0,
    pads: stats.pads || 0,
    trackLengthMm: round(stats.trackLengthMm || 0, 2),
    copperLayerCount: (model.board && model.board.copperLayerCount) || 0,
    thicknessMm: (model.board && model.board.thicknessMm) || 0,
    coverageComplete: (model.checks && model.checks.coverage && model.checks.coverage.complete) !== false,
    rules,
  }
}

function itemLayer(item) {
  return String((item && item.layer) || (item && item.t === 'via' ? 'via' : ''))
}

function snapshotSvg(model, { label, netColorMode = false, alpha = 1, width = DEFAULT_WIDTH, metrics } = {}) {
  const bbox = model.board && model.board.bbox
  if (!bbox || !(bbox.w > 0) || !(bbox.h > 0)) throw new Error('板框无效，无法生成 PCB 快照。')
  const margin = Math.max(2, Math.min(bbox.w, bbox.h) * 0.055)
  const w = bbox.w + margin * 2
  const h = bbox.h + margin * 2
  const outWidth = Math.max(400, Math.min(2400, Number(width) || DEFAULT_WIDTH))
  const outHeight = Math.round(outWidth * h / w)
  const boardLayers = Array.isArray(model.board.layers) ? model.board.layers : []
  const visible = new Set()
  for (const layer of boardLayers) {
    const kind = layer.kind || kindOfLayerName(layer.name)
    if (kind === 'copper' || kind === 'silkscreen' || kind === 'edge') visible.add(layer.name)
  }
  const items = (model.pcb && model.pcb.items) || []
  const order = { zone: 0, line: 1, arc: 1, poly: 1, rect: 1, circle: 1, pad: 2, via: 3, text: 4 }
  const sorted = items.map((item, index) => ({ item, index })).filter(({ item }) => {
    if (!item) return false
    if (item.t === 'via') return true
    const layer = itemLayer(item)
    return visible.has(layer) || layer === 'Edge.Cuts'
  }).sort((a, b) => (order[a.item.t] ?? 0) - (order[b.item.t] ?? 0) || a.index - b.index)
  const parts = []
  for (const { item } of sorted) {
    const layer = itemLayer(item)
    const kind = kindOfLayerName(layer)
    const isCopper = kind === 'copper' || item.t === 'via' || item.t === 'pad' || item.t === 'zone'
    const net = typeof item.net === 'string' ? item.net : ''
    const color = netColorMode && net && isCopper ? netColor(net) : layerColor(layer, kind)
    if (item.t === 'zone') {
      const d = zonePath(item)
      if (!d) continue
      const outline = item.keepout || item.fill === false
      parts.push('<path d="' + esc(d) + '" fill-rule="evenodd" fill="' + (outline ? 'none' : esc(color)) + '" fill-opacity="' + (item.net ? '0.26' : '0.18') + '" stroke="' + esc(item.keepout ? '#ffb84d' : color) + '" stroke-opacity="0.65" stroke-width="' + (outline ? '0.08' : '0.04') + '"' + (outline ? ' stroke-dasharray="0.6 0.5"' : '') + ' />')
    } else if (item.t === 'line') {
      if (![item.x1, item.y1, item.x2, item.y2].every(Number.isFinite)) continue
      const widthMm = Math.max(Number(item.width) || 0.12, 0.04)
      parts.push('<line x1="' + item.x1 + '" y1="' + item.y1 + '" x2="' + item.x2 + '" y2="' + item.y2 + '" stroke="' + esc(color) + '" stroke-width="' + widthMm + '" stroke-linecap="round" stroke-opacity="' + (layer === 'Edge.Cuts' ? '1' : '0.9') + '" />')
    } else if (item.t === 'arc') {
      const d = arcPath(item)
      if (!d) continue
      parts.push('<path d="' + esc(d) + '" fill="none" stroke="' + esc(color) + '" stroke-width="' + Math.max(Number(item.width) || 0.12, 0.04) + '" stroke-linecap="round" />')
    } else if (item.t === 'pad') {
      const x = Number(item.x)
      const y = Number(item.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      if (item.plated === false) {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + (Number(item.drill) || 0.5) / 2 + '" fill="' + CANVAS_BG + '" stroke="' + EDGE_COLOR + '" stroke-width="0.06" />')
        continue
      }
      const pw = Math.max(Number(item.w) || 0.4, 0.05)
      const ph = Math.max(Number(item.h) || 0.4, 0.05)
      const fill = netColorMode && net ? netColor(net) : PAD_COLOR
      const angle = Number(item.angle) || 0
      let shape
      if (String(item.shape || '').toLowerCase() === 'circle') shape = '<ellipse rx="' + pw / 2 + '" ry="' + ph / 2 + '" fill="' + fill + '" />'
      else shape = '<rect x="' + (-pw / 2) + '" y="' + (-ph / 2) + '" width="' + pw + '" height="' + ph + '" rx="' + (Number(item.rx) || 0.08) + '" fill="' + fill + '" />'
      parts.push('<g transform="translate(' + x + ' ' + y + ')' + (angle ? ' rotate(' + angle + ')' : '') + '">' + shape + (Number(item.drill) > 0 ? '<circle r="' + Number(item.drill) / 2 + '" fill="' + CANVAS_BG + '" />' : '') + '</g>')
    } else if (item.t === 'via') {
      const x = Number(item.x)
      const y = Number(item.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      const ring = netColorMode && net ? netColor(net) : VIA_COLOR
      parts.push('<g transform="translate(' + x + ' ' + y + ')"><circle r="' + (Number(item.size) || 0.6) / 2 + '" fill="' + ring + '" /><circle r="' + (Number(item.drill) || 0.3) / 2 + '" fill="' + CANVAS_BG + '" /></g>')
    } else if (item.t === 'text') {
      if (!(visible.has(layer)) || layer !== 'F.SilkS' && layer !== 'B.SilkS' && layer !== 'F.Silkscreen' && layer !== 'B.Silkscreen') continue
      const x = Number(item.x)
      const y = Number(item.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      const size = Math.max(Number(item.height) || 1, 0.4)
      const angle = Number(item.angle) || 0
      parts.push('<text x="' + x + '" y="' + y + '" fill="' + SILK_COLOR + '" font-size="' + size + '" text-anchor="middle" dominant-baseline="middle" transform="' + (angle ? 'rotate(' + angle + ' ' + x + ' ' + y + ')' : '') + '">' + esc(item.text) + '</text>')
    }
  }
  if (!sorted.some(({ item }) => item.layer === 'Edge.Cuts')) {
    parts.push('<rect x="' + bbox.x + '" y="' + bbox.y + '" width="' + bbox.w + '" height="' + bbox.h + '" fill="none" stroke="' + EDGE_COLOR + '" stroke-width="0.25" />')
  }
  const caption = 'iUniva · PCB 快照' + (metrics ? ' · 错误 ' + metrics.errors + ' / 警告 ' + metrics.warnings + ' / 飞线 ' + metrics.airwires : '')
  const captionSize = Math.max(1.1, margin * 0.45)
  const captionY = bbox.y - margin + captionSize * 0.9
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + outWidth + '" height="' + outHeight + '" viewBox="' + (bbox.x - margin) + ' ' + (bbox.y - margin) + ' ' + w + ' ' + h + '">\n' +
    '<rect x="' + (bbox.x - margin) + '" y="' + (bbox.y - margin) + '" width="' + w + '" height="' + h + '" fill="' + CANVAS_BG + '" />\n' +
    '<text x="' + (bbox.x - margin + 1) + '" y="' + captionY + '" fill="#d8d2c0" font-size="' + captionSize + '" dominant-baseline="middle">' + esc(caption) + '</text>\n' +
    '<g opacity="' + Math.max(0.2, Math.min(1, Number(alpha) || 1)) + '">' + parts.join('\n') + '</g>\n' +
    '</svg>\n'
}

async function svgToPng(svg, file) {
  try {
    const { createCanvas, loadImage, ImageData } = await import('@napi-rs/canvas')
    const image = await loadImage(Buffer.from(svg))
    const canvas = createCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    fs.writeFileSync(file, canvas.toBuffer('image/png'))
    return { ok: true, width: image.width, height: image.height }
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) }
  }
}

async function comparePng(beforeFile, afterFile, diffFile) {
  try {
    const { createCanvas, loadImage, ImageData } = await import('@napi-rs/canvas')
    const before = await loadImage(beforeFile)
    const after = await loadImage(afterFile)
    if (before.width !== after.width || before.height !== after.height) return { ok: false, error: '尺寸不同，无法逐像素比较。' }
    const w = before.width
    const h = before.height
    const ca = createCanvas(w, h)
    const cb = createCanvas(w, h)
    const xa = ca.getContext('2d')
    const xb = cb.getContext('2d')
    xa.drawImage(before, 0, 0)
    xb.drawImage(after, 0, 0)
    const da = xa.getImageData(0, 0, w, h).data
    const db = xb.getImageData(0, 0, w, h).data
    let changed = 0
    const mask = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < da.length; i += 4) {
      const delta = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])
      const changedPixel = delta > PIXEL_THRESHOLD
      if (changedPixel) changed += 1
      if (changedPixel) { mask[i] = 255; mask[i + 1] = 70; mask[i + 2] = 70; mask[i + 3] = 255 }
      else {
        const gray = Math.round((db[i] + db[i + 1] + db[i + 2]) / 3 * 0.35)
        mask[i] = gray; mask[i + 1] = gray; mask[i + 2] = gray; mask[i + 3] = 255
      }
    }
    const diff = createCanvas(w, h)
    diff.getContext('2d').putImageData(new ImageData(mask, w, h), 0, 0)
    fs.writeFileSync(diffFile, diff.toBuffer('image/png'))
    return { ok: true, changedPixels: changed, totalPixels: w * h, percent: round(changed / (w * h) * 100, 3), width: w, height: h }
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) }
  }
}

async function sideBySide(beforeFile, afterFile, outFile, beforeLabel, afterLabel) {
  try {
    const { createCanvas, loadImage } = await import('@napi-rs/canvas')
    const before = await loadImage(beforeFile)
    const after = await loadImage(afterFile)
    if (before.width !== after.width || before.height !== after.height) return null
    const gap = 16
    const header = 34
    const canvas = createCanvas(before.width * 2 + gap, before.height + header)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#10151c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#d8d2c0'
    ctx.font = '600 18px sans-serif'
    ctx.fillText('改前 · ' + (beforeLabel || ''), 8, 23)
    ctx.fillText('改后 · ' + (afterLabel || ''), before.width + gap + 8, 23)
    ctx.drawImage(before, 0, header)
    ctx.drawImage(after, before.width + gap, header)
    fs.writeFileSync(outFile, canvas.toBuffer('image/png'))
    return true
  } catch { return null }
}

function latestSnapshot(dir, excludeLabel) {
  if (!fs.existsSync(dir)) return null
  let best = null
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
      if (!data || data.schema !== SNAPSHOT_SCHEMA || data.label === excludeLabel) continue
      if (!best || (data.createdAt || '') > (best.createdAt || '')) best = data
    } catch { /* 跳过非快照 JSON */ }
  }
  return best
}

function delta(before, after) {
  const changes = {}
  for (const key of METRIC_KEYS) {
    const a = Number(before[key]) || 0
    const b = Number(after[key]) || 0
    if (a !== b) changes[key] = round(b - a, 2)
  }
  return changes
}

function diffRules(before, after) {
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})])
  const rows = []
  for (const key of keys) {
    const a = Number((before || {})[key]) || 0
    const b = Number((after || {})[key]) || 0
    if (a !== b) rows.push(key + '：' + a + ' → ' + b + '（' + (b - a > 0 ? '+' : '') + (b - a) + '）')
  }
  return rows
}

export const SNAPSHOT_DEFINITION = {
  name: 'pcb_snapshot',
  description: '生成 PCB 2D 预览快照（SVG/PNG）并对比上一张：写指标 JSON、自检对比报告和像素差异图，用于改前/改后核验。快照写到 pcb/<工程名>/snapshots/；compare 省略时自动找最新一张不同 label 的快照。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程路径：KiCad 工程文件、立创EDA 专业版工程文件或工程目录；省略时要求工作区里只有一个工程。' },
      name: { type: 'string', description: '输出子目录名（默认工程名），快照写到 <工作区>/pcb/<名字>/snapshots/。' },
      label: { type: 'string', description: '快照标签，例如 改前 / 改后；默认 快照。' },
      compare: { type: 'string', description: '可选：与哪个标签的快照比较；省略时自动找最新一张不同标签的快照。' },
      netColor: { type: 'boolean', description: '可选：快照是否按网络着色，默认 false。' },
      alpha: { type: 'number', description: '可选：叠层透明度 0.2–1，默认 1。' },
      width: { type: 'number', description: '可选：PNG/SVG 显示宽度，默认 1200，限制 400–2400。' },
    },
    additionalProperties: false,
  },
}

export async function runPcbSnapshot({ workspace, dir, model, args }) {
  const started = Date.now()
  const snapshotDir = path.join(dir, 'snapshots')
  fs.mkdirSync(snapshotDir, { recursive: true })
  const label = safeLabel(args && args.label)
  const metrics = snapshotMetrics(model)
  const options = { netColorMode: Boolean(args && args.netColor), alpha: Number(args && args.alpha) || 1, width: Number(args && args.width) || DEFAULT_WIDTH }
  const svg = snapshotSvg(model, { label, ...options, metrics })
  const svgFile = path.join(snapshotDir, label + '.svg')
  const pngFile = path.join(snapshotDir, label + '.png')
  fs.writeFileSync(svgFile, svg, 'utf8')
  const png = await svgToPng(svg, pngFile)
  const snapshot = {
    schema: SNAPSHOT_SCHEMA,
    label,
    createdAt: new Date().toISOString(),
    boardRevision: model.project && model.project.boardRevision ? model.project.boardRevision : null,
    options: { netColor: options.netColorMode, alpha: options.alpha, width: options.width },
    metrics,
    files: { svg: svgFile, png: png.ok ? pngFile : null },
    svgSha256: createHash('sha256').update(svg).digest('hex'),
  }
  const jsonFile = path.join(snapshotDir, label + '.json')
  fs.writeFileSync(jsonFile, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')

  let previous = null
  if (args && args.compare) previous = JSON.parse(fs.readFileSync(path.join(snapshotDir, safeLabel(args.compare) + '.json'), 'utf8'))
  else previous = latestSnapshot(snapshotDir, label)

  const deliverables = [svgFile, png.ok ? pngFile : null, jsonFile].filter(Boolean)
  let compareFile = null
  let diffFile = null
  let sideFile = null
  let pixel = null
  let report = ''
  if (previous && previous.metrics) {
    const before = previous.metrics
    const after = metrics
    const changes = delta(before, after)
    const ruleChanges = diffRules(before.rules, after.rules)
    if (png.ok && previous.files && previous.files.png && fs.existsSync(previous.files.png)) {
      diffFile = path.join(snapshotDir, '差异-' + previous.label + '-' + label + '.png')
      pixel = await comparePng(previous.files.png, pngFile, diffFile)
      sideFile = path.join(snapshotDir, '对比-' + previous.label + '-' + label + '.png')
      await sideBySide(previous.files.png, pngFile, sideFile, previous.label, label)
    }
    const afterPass = after.errors === 0 && after.airwires === 0
    const verdict = afterPass ? '通过（0 错误 / 0 飞线）' : '未通过（错误 ' + after.errors + ' / 飞线 ' + after.airwires + '）'
    const lines = []
    lines.push('# PCB 快照对比 · ' + previous.label + ' → ' + label, '')
    lines.push('- 生成时间：' + snapshot.createdAt)
    lines.push('- 自检结论：' + verdict)
    lines.push('- 规则变化：' + (ruleChanges.length ? ruleChanges.join('；') : '无'))
    lines.push('- 像素差异：' + (pixel && pixel.ok ? pixel.percent + '%（阈值 ' + PIXEL_THRESHOLD + '，' + pixel.changedPixels + ' / ' + pixel.totalPixels + ' 像素）' : (pixel && pixel.error ? pixel.error : '未生成 PNG，跳过像素比较')))
    lines.push('', '| 指标 | 改前 | 改后 | 变化 |', '| --- | ---: | ---: | ---: |')
    const labels = { errors: '错误', warnings: '警告', info: '提示', airwires: '飞线', segments: '走线段', vias: '过孔', zones: '铜区', footprints: '器件', nets: '网络', pads: '焊盘', trackLengthMm: '走线总长 mm' }
    for (const key of METRIC_KEYS) {
      const a = Number(before[key]) || 0
      const b = Number(after[key]) || 0
      lines.push('| ' + (labels[key] || key) + ' | ' + a + ' | ' + b + ' | ' + (b === a ? '0' : (b - a > 0 ? '+' : '') + round(b - a, 2)) + ' |')
    }
    lines.push('', '快照：' + path.relative(workspace, previous.files.svg) + ' → ' + path.relative(workspace, svgFile))
    if (sideFile) lines.push('并排图：' + path.relative(workspace, sideFile))
    if (diffFile) lines.push('像素差异图：' + path.relative(workspace, diffFile))
    report = lines.join('\n') + '\n'
    compareFile = path.join(snapshotDir, '自检对比-' + previous.label + '-' + label + '.md')
    fs.writeFileSync(compareFile, report, 'utf8')
    deliverables.push(compareFile)
    if (sideFile) deliverables.push(sideFile)
    if (diffFile) deliverables.push(diffFile)
  } else {
    report = '# PCB 快照 · ' + label + '\n\n- 错误 ' + metrics.errors + ' / 警告 ' + metrics.warnings + ' / 提示 ' + metrics.info + '；飞线 ' + metrics.airwires + '。\n- 这是第一张快照；下一步修改后以相同 label 规则生成第二张并对比。\n'
  }

  const shown = deliverables.map((file) => path.relative(workspace, file)).join('\n')
  const output = ['## PCB 快照 · ' + label, '', '- 错误 ' + metrics.errors + ' / 警告 ' + metrics.warnings + ' / 提示 ' + metrics.info + '；飞线 ' + metrics.airwires + '。', '- 快照：' + path.relative(workspace, svgFile) + (png.ok ? ' / ' + path.relative(workspace, pngFile) : '（PNG 未生成：' + (png.error || '环境没有图片引擎') + '）'), previous ? '\n' + report : report, '', '交付文件：', shown].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, deliverables, deliverable: deliverables[0], resultMeta: { errors: metrics.errors, warn: metrics.warnings, airwires: metrics.airwires, compare: previous ? previous.label + '→' + label : null } }
}
