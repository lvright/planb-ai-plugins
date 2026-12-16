'use strict'

/**
 * 知识库文件预览渲染器
 *
 * 把图纸转成渲染层可以直接内嵌的图片：DXF/SVG 走矢量，PDF 走 pdftoppm 或 Quartz 兜底，
 * STL 画实际网格着色预览，STEP/IGES 优先用本机 OCP 网格化后画实际模型，缺 OCP 时 STEP 回退外包尺寸示意。
 * 预览是增强能力，所有失败路径都返回 null 而不是抛错：
 * 缺 Poppler、缺 PyObjC、文件损坏、超时都不应该阻断知识库的其他功能。
 *
 * 契约：createPreviewRenderer(options) 返回 { generate(absPath, ext, hint) }，
 * generate 解析出 { contentType, body, kind, width, height, note } 或 null。
 */

const { execFile, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { TextDecoder } = require('node:util')

const CANVAS_WIDTH = 1200
const CANVAS_HEIGHT = 800
const CANVAS_PADDING = 28
const MAX_ENTITIES = 15000
const MAX_POINTS_PER_ENTITY = 6000
const MAX_TRIANGLES = 4000
const DEFAULT_TIMEOUT_MS = 8000
const PDF_TIMEOUT_MS = 15000
const STEP_TIMEOUT_MS = 25000
const MAX_TIMEOUT_MS = 60000
const DEFAULT_MAX_OUTPUT_BYTES = 24 * 1024 * 1024
const MAX_OUTPUT_BYTES_CAP = 128 * 1024 * 1024
const CACHE_MAX_ENTRIES = 20
const CACHE_MAX_BYTES = 128 * 1024 * 1024
const CACHE_MAX_BODY_BYTES = 64 * 1024 * 1024
const MAX_STL_BYTES = 256 * 1024 * 1024
const STROKE_COLOR = '#334155'
const AUX_COLOR = '#94a3b8'
const TEXT_COLOR = '#64748b'
const PDF_DPI = 110
const PDF_RENDER_TARGET = 'page'
const SCRIPT_PDF = path.join(__dirname, '..', 'native', 'render_pdf.py')
const SCRIPT_MODEL = path.join(__dirname, '..', 'native', 'model_preview.py')
const PDFTOPPM_DIRS = ['/opt/homebrew/bin', '/usr/local/bin']
const PYTHON_PROBE_ARGS = ['-c', 'import Quartz']
const OCP_PROBE_ARGS = ['-c', 'from OCP.STEPControl import STEPControl_Reader; from OCP.BRepMesh import BRepMesh_IncrementalMesh']
const PYTHON_PROBE_TIMEOUT = 5000
const OCP_PROBE_TIMEOUT = 15000
const PYTHON_CANDIDATES = [
  'python3',
  '/opt/anaconda3/bin/python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
]
const CHILD_MAX_BUFFER = 2 * 1024 * 1024
const PREVIEW_RESULT_PREFIX = 'PREVIEW_RESULT'
const MODEL_RESULT_PREFIX = 'MODEL_PREVIEW_RESULT'
const MODEL_PREVIEW_BUDGET = 4500
const DEADLINE_SENTINEL = Symbol('preview-deadline')
const SAMPLE_FONT = 'Helvetica, Arial, sans-serif'

const IMAGE_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
}

const SUPPORTED_EXTENSIONS = new Set([
  'dxf', 'dwg', 'pdf', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'stl', 'step', 'stp', 'iges', 'igs',
])

const GEOMETRY_ENTITY_TYPES = new Set(['LINE', 'LWPOLYLINE', 'POLYLINE', 'CIRCLE', 'ARC', 'SPLINE'])
const TEXT_ENTITY_TYPES = new Set(['TEXT', 'MTEXT'])

// AutoCAD 的 $DWGCODEPAGE 取值 → Node TextDecoder 支持的编码
const DXF_CODEPAGES = {
  ANSI_936: 'gb18030',
  ANSI_950: 'big5',
  ANSI_932: 'shift_jis',
  ANSI_949: 'euc-kr',
  ANSI_1252: 'windows-1252',
  ANSI_1251: 'windows-1251',
  ANSI_874: 'windows-874',
  ANSI_65001: 'utf-8',
  UTF8: 'utf-8',
}

/** 把选项夹到整数区间，非法值回退默认 */
function clampInt(value, fallback, low, high) {
  const number = Number.parseInt(value, 10)
  if (!Number.isFinite(number)) return fallback
  return Math.min(high, Math.max(low, number))
}

/** 规整扩展名：优先信任宿主传入的 ext，缺失时退回文件后缀 */
function normalizeExtension(ext, filePath) {
  const raw = typeof ext === 'string' && ext.trim()
    ? ext.trim()
    : path.extname(String(filePath || ''))
  return raw.replace(/^\./, '').trim().toLowerCase()
}

/** SVG 文本转义，避免图纸文字里的尖括号引号破坏 XML */
function escapeXml(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, (char) => {
    if (char === '&') return '&amp;'
    if (char === '<') return '&lt;'
    if (char === '>') return '&gt;'
    if (char === '"') return '&quot;'
    return '&apos;'
  })
}

/** 紧凑输出坐标：最多两位小数，去掉尾零 */
function formatNumber(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  if (Math.abs(number) >= 1e9) return String(Math.round(number))
  return String(Number(number.toFixed(2)))
}

/** 统一画布外壳：1200x800 白底，contentParts 是内部片段，caption 是底部诚实标注 */
function wrapSvg(contentParts, caption) {
  const parts = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + CANVAS_WIDTH + '" height="' + CANVAS_HEIGHT + '" viewBox="0 0 ' + CANVAS_WIDTH + ' ' + CANVAS_HEIGHT + '">',
    '<rect width="' + CANVAS_WIDTH + '" height="' + CANVAS_HEIGHT + '" fill="#ffffff"/>',
  ]
  for (const part of contentParts) {
    if (part) parts.push(part)
  }
  if (caption) {
    parts.push('<text x="' + CANVAS_PADDING + '" y="' + (CANVAS_HEIGHT - 14) + '" font-family="' + SAMPLE_FONT + '" font-size="11" fill="' + AUX_COLOR + '">' + escapeXml(caption) + '</text>')
  }
  parts.push('</svg>')
  return parts.join('\n')
}

/** 读文件头固定字节，失败返回空 Buffer */
function readHead(file, bytes) {
  const size = Math.max(0, Number(bytes) || 0)
  const buffer = Buffer.alloc(size)
  let handle = null
  try {
    handle = fs.openSync(file, 'r')
    const read = fs.readSync(handle, buffer, 0, size, 0)
    return buffer.subarray(0, read)
  } catch {
    return Buffer.alloc(0)
  } finally {
    if (handle !== null) { try { fs.closeSync(handle) } catch { /* 关闭失败不影响读取结果 */ } }
  }
}

function createTextDecoder(encoding) {
  const label = typeof encoding === 'string' && encoding.trim() ? encoding.trim() : 'utf-8'
  try {
    return new TextDecoder(label, { fatal: false })
  } catch {
    return new TextDecoder('utf-8', { fatal: false })
  }
}

/**
 * 按行流式读取文本文件，onLine 返回 false 时提前停止
 * 返回 false 表示 IO / 解码异常；提前停止不算失败
 */
async function readFileLines(file, options, onLine) {
  const decoder = createTextDecoder(options && options.encoding)
  const stream = fs.createReadStream(file, { highWaterMark: 1024 * 1024 })
  let carry = ''
  let stopped = false
  let failed = false
  try {
    for await (const chunk of stream) {
      carry += decoder.decode(chunk, { stream: true })
      const parts = carry.split('\n')
      carry = parts.pop()
      for (let index = 0; index < parts.length; index += 1) {
        const raw = parts[index]
        const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
        if (onLine(line) === false) {
          stopped = true
          break
        }
      }
      if (stopped) break
    }
    if (!stopped && !failed) {
      carry += decoder.decode()
      if (carry) {
        const line = carry.endsWith('\r') ? carry.slice(0, -1) : carry
        onLine(line)
      }
    }
  } catch {
    failed = true
  }
  return !failed
}

/** 判断 DXF 文字编码：优先 header 的 $DWGCODEPAGE，R2007 起按 UTF-8 解释 */
function detectDxfEncoding(file) {
  const head = readHead(file, 1024 * 1024)
  const latin = head.toString('latin1')
  const codeMatch = /\$DWGCODEPAGE\s*[\r\n]+\s*3\s*[\r\n]+\s*([A-Za-z0-9_]+)/.exec(latin)
  const code = codeMatch ? codeMatch[1].toUpperCase() : ''
  const declared = DXF_CODEPAGES[code] || ''
  const versionMatch = /\$ACADVER\s*[\r\n]+\s*1\s*[\r\n]+\s*(AC\d{4})/.exec(latin)
  const version = versionMatch ? versionMatch[1] : ''
  let utf8Strict = true
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(head)
  } catch {
    utf8Strict = false
  }
  if (version && Number(version.slice(2)) >= 1021 && utf8Strict) return 'utf-8'
  if (!declared) {
    if (utf8Strict) return 'utf-8'
    if (/[^\x00-\x7F]/.test(latin)) return 'gb18030'
    return 'utf-8'
  }
  if (declared !== 'utf-8') {
    const decoded = createTextDecoder(declared).decode(head)
    const replacements = (decoded.match(/\uFFFD/g) || []).length
    if (replacements > 8 && utf8Strict) return 'utf-8'
  }
  return declared
}

function parseDxfNumber(value) {
  const number = Number(String(value || '').trim())
  return Number.isFinite(number) ? number : null
}

function createDxfState(deadline) {
  return {
    entities: [],
    truncated: false,
    timedOut: false,
    stopped: false,
    deadline,
    section: '',
    awaitingSection: false,
    pendingCode: null,
    lineCount: 0,
    current: null,
    activePolyline: null,
  }
}

function createDxfEntity(type) {
  switch (type) {
    case 'LINE':
      return { type, x1: null, y1: null, x2: null, y2: null }
    case 'LWPOLYLINE':
      return { type, points: [], closed: false }
    case 'CIRCLE':
      return { type, cx: null, cy: null, r: null }
    case 'ARC':
      return { type, cx: null, cy: null, r: null, startAngle: 0, endAngle: 360 }
    case 'SPLINE':
      return { type, points: [] }
    case 'TEXT':
      return { type, x: null, y: null, ax: null, ay: null, text: '', rotation: 0 }
    case 'MTEXT':
      return { type, x: null, y: null, chunks: [], rotation: 0 }
    default:
      return null
  }
}

function finishDxfPolyline(state) {
  const polyline = state.activePolyline
  state.activePolyline = null
  if (!polyline) return
  if (!finalizeDxfPoints(polyline)) return
  if (state.entities.length >= MAX_ENTITIES) {
    state.truncated = true
    state.stopped = true
    return
  }
  state.entities.push(polyline)
}

/** 清理多段线/样条点：丢掉缺坐标的点，按上限截断 */
function finalizeDxfPoints(entity) {
  const points = []
  for (const point of entity.points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue
    points.push([point[0], point[1]])
    if (points.length >= MAX_POINTS_PER_ENTITY) break
  }
  entity.points = points
  return points.length >= 2
}

/** 把 CAD 的文字转义还原成可读文本，MTEXT 的排版控制码直接丢掉 */
function cleanDxfText(raw) {
  let text = String(raw === null || raw === undefined ? '' : raw)
  text = text.replace(/\\U\+([0-9A-Fa-f]{4})/g, (match, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
  text = text.replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[cC]/g, 'Ø').replace(/%%%/g, '%')
  text = text.replace(/\\P/gi, ' ').replace(/\\~/g, ' ')
  text = text.replace(/\\M\+[0-9A-Fa-f]{5}/g, '')
  text = text.replace(/\\[fFhHwWqQtTaApP][^;\\]*;/g, '')
  text = text.replace(/\\S([^;\\]*);/g, '$1')
  text = text.replace(/\\[{}]/g, (match) => match.slice(1))
  text = text.replace(/[{}]/g, '')
  text = text.replace(/\s+/g, ' ').trim()
  return text.slice(0, 200)
}

function finalizeDxfEntity(state) {
  const entity = state.current
  state.current = null
  if (!entity) return
  if (entity.type === 'VERTEX') return
  if (entity === state.activePolyline || entity.type === 'POLYLINE') return
  if (TEXT_ENTITY_TYPES.has(entity.type)) {
    const raw = entity.type === 'MTEXT' ? entity.chunks.join('') : entity.text
    entity.text = cleanDxfText(raw)
    if (!entity.text) return
  }
  if (!isValidDxfEntity(entity)) return
  if (state.entities.length >= MAX_ENTITIES) {
    state.truncated = true
    state.stopped = true
    return
  }
  state.entities.push(entity)
}

function isValidDxfEntity(entity) {
  switch (entity.type) {
    case 'LINE':
      return Number.isFinite(entity.x1) && Number.isFinite(entity.y1)
        && Number.isFinite(entity.x2) && Number.isFinite(entity.y2)
    case 'LWPOLYLINE':
    case 'SPLINE':
      return finalizeDxfPoints(entity)
    case 'CIRCLE':
      return Number.isFinite(entity.cx) && Number.isFinite(entity.cy)
        && Number.isFinite(entity.r) && entity.r > 0
    case 'ARC':
      return Number.isFinite(entity.cx) && Number.isFinite(entity.cy)
        && Number.isFinite(entity.r) && entity.r > 0
        && Number.isFinite(entity.startAngle) && Number.isFinite(entity.endAngle)
    case 'TEXT':
    case 'MTEXT':
      return Number.isFinite(entity.x) && Number.isFinite(entity.y)
    default:
      return false
  }
}

function handleDxfBoundary(state, type) {
  finalizeDxfEntity(state)
  state.current = null
  if (type === 'SECTION') {
    state.awaitingSection = true
    return
  }
  if (type === 'ENDSEC') {
    state.section = ''
    state.awaitingSection = false
    return
  }
  if (type === 'EOF') {
    state.stopped = true
    return
  }
  if (state.section !== 'ENTITIES') return
  if (type === 'SEQEND') {
    finishDxfPolyline(state)
    return
  }
  if (state.activePolyline && type !== 'VERTEX') finishDxfPolyline(state)
  if (type === 'VERTEX') {
    if (state.activePolyline) state.current = { type: 'VERTEX' }
    return
  }
  if (type === 'POLYLINE') {
    const polyline = { type: 'POLYLINE', points: [], closed: false }
    state.activePolyline = polyline
    state.current = polyline
    return
  }
  if (GEOMETRY_ENTITY_TYPES.has(type) || TEXT_ENTITY_TYPES.has(type)) {
    state.current = createDxfEntity(type)
  }
}

function consumeDxfPair(state, code, value) {
  const trimmed = value.trim()
  if (code === 0) {
    handleDxfBoundary(state, trimmed.toUpperCase())
    return
  }
  if (state.awaitingSection && code === 2) {
    state.section = trimmed.toUpperCase()
    state.awaitingSection = false
    return
  }
  const entity = state.current
  if (!entity) return
  switch (entity.type) {
    case 'LINE':
      if (code === 10) entity.x1 = parseDxfNumber(trimmed)
      else if (code === 20) entity.y1 = parseDxfNumber(trimmed)
      else if (code === 11) entity.x2 = parseDxfNumber(trimmed)
      else if (code === 21) entity.y2 = parseDxfNumber(trimmed)
      break
    case 'LWPOLYLINE':
      if (code === 70) entity.closed = (Number.parseInt(trimmed, 10) & 1) === 1
      else if (code === 10) entity.points.push([parseDxfNumber(trimmed), null])
      else if (code === 20) assignDxfPointY(entity.points, parseDxfNumber(trimmed))
      break
    case 'VERTEX':
      if (state.activePolyline && code === 10) state.activePolyline.points.push([parseDxfNumber(trimmed), null])
      else if (state.activePolyline && code === 20) assignDxfPointY(state.activePolyline.points, parseDxfNumber(trimmed))
      break
    case 'POLYLINE':
      if (code === 70) entity.closed = (Number.parseInt(trimmed, 10) & 1) === 1
      break
    case 'SPLINE':
      if (code === 10) {
        if (entity.points.length < MAX_POINTS_PER_ENTITY) entity.points.push([parseDxfNumber(trimmed), null])
      } else if (code === 20) {
        assignDxfPointY(entity.points, parseDxfNumber(trimmed))
      }
      break
    case 'CIRCLE':
      if (code === 10) entity.cx = parseDxfNumber(trimmed)
      else if (code === 20) entity.cy = parseDxfNumber(trimmed)
      else if (code === 40) entity.r = parseDxfNumber(trimmed)
      break
    case 'ARC':
      if (code === 10) entity.cx = parseDxfNumber(trimmed)
      else if (code === 20) entity.cy = parseDxfNumber(trimmed)
      else if (code === 40) entity.r = parseDxfNumber(trimmed)
      else if (code === 50) entity.startAngle = parseDxfNumber(trimmed)
      else if (code === 51) entity.endAngle = parseDxfNumber(trimmed)
      break
    case 'TEXT':
      if (code === 10) entity.x = parseDxfNumber(trimmed)
      else if (code === 20) entity.y = parseDxfNumber(trimmed)
      else if (code === 11) entity.ax = parseDxfNumber(trimmed)
      else if (code === 21) entity.ay = parseDxfNumber(trimmed)
      else if (code === 40) entity.height = parseDxfNumber(trimmed)
      else if (code === 50) entity.rotation = parseDxfNumber(trimmed)
      else if (code === 1) entity.text = entity.text ? entity.text + trimmed : trimmed
      break
    case 'MTEXT':
      if (code === 10) entity.x = parseDxfNumber(trimmed)
      else if (code === 20) entity.y = parseDxfNumber(trimmed)
      else if (code === 40) entity.height = parseDxfNumber(trimmed)
      else if (code === 50) entity.rotation = parseDxfNumber(trimmed)
      else if (code === 1 || code === 3) entity.chunks.push(trimmed)
      break
    default:
      break
  }
}

function assignDxfPointY(points, value) {
  if (!points.length || !Number.isFinite(value)) return
  const last = points[points.length - 1]
  if (last[1] === null) last[1] = value
}

function consumeDxfLine(state, rawLine) {
  const line = rawLine.trim()
  if (state.pendingCode === null) {
    const code = Number.parseInt(line, 10)
    if (Number.isFinite(code)) state.pendingCode = code
    return
  }
  const code = state.pendingCode
  state.pendingCode = null
  state.lineCount += 1
  if ((state.lineCount & 4095) === 0 && Date.now() > state.deadline) {
    state.timedOut = true
    state.stopped = true
    return
  }
  if (state.stopped) return
  consumeDxfPair(state, code, line)
}

/** 流式解析 DXF：只收集 ENTITIES 里的线、弧、圆、样条与文字，不展开 INSERT */
async function parseDxfFile(file, deadline) {
  const encoding = detectDxfEncoding(file)
  const state = createDxfState(deadline)
  const ok = await readFileLines(file, { encoding }, (line) => {
    consumeDxfLine(state, line)
    return !state.stopped
  })
  if (!ok) return null
  finalizeDxfEntity(state)
  finishDxfPolyline(state)
  return state
}

function normalizeDegrees(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return ((number % 360) + 360) % 360
}

/** 圆弧扫过的角度（度）；起止角相同时按整圆处理，与 CAD 里 0/360 的写法一致 */
function arcSweep(startAngle, endAngle) {
  const start = normalizeDegrees(startAngle)
  const end = normalizeDegrees(endAngle)
  const sweep = (end - start + 360) % 360
  return sweep < 0.01 ? 360 : sweep
}

function arcPoint(cx, cy, r, angleDeg) {
  const radians = (angleDeg * Math.PI) / 180
  return [cx + r * Math.cos(radians), cy + r * Math.sin(radians)]
}

/** 圆弧包围盒：端点加落在扫过范围内的四个象限点 */
function arcBounds(cx, cy, r, startAngle, endAngle) {
  const start = normalizeDegrees(startAngle)
  const sweep = arcSweep(startAngle, endAngle)
  const points = [arcPoint(cx, cy, r, start), arcPoint(cx, cy, r, start + sweep)]
  for (const angle of [0, 90, 180, 270]) {
    const relative = (angle - start + 360) % 360
    if (relative <= sweep + 0.001) points.push(arcPoint(cx, cy, r, angle))
  }
  return points
}

function createBounds() {
  return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
}

function extendBounds(bounds, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  if (x < bounds.minX) bounds.minX = x
  if (y < bounds.minY) bounds.minY = y
  if (x > bounds.maxX) bounds.maxX = x
  if (y > bounds.maxY) bounds.maxY = y
}

function dxfBounds(entities) {
  const bounds = createBounds()
  for (const entity of entities) {
    switch (entity.type) {
      case 'LINE':
        extendBounds(bounds, entity.x1, entity.y1)
        extendBounds(bounds, entity.x2, entity.y2)
        break
      case 'LWPOLYLINE':
      case 'POLYLINE':
      case 'SPLINE':
        for (const point of entity.points) extendBounds(bounds, point[0], point[1])
        break
      case 'CIRCLE':
        extendBounds(bounds, entity.cx - entity.r, entity.cy - entity.r)
        extendBounds(bounds, entity.cx + entity.r, entity.cy + entity.r)
        break
      case 'ARC':
        for (const point of arcBounds(entity.cx, entity.cy, entity.r, entity.startAngle, entity.endAngle)) {
          extendBounds(bounds, point[0], point[1])
        }
        break
      default:
        break
    }
  }
  if (!Number.isFinite(bounds.minX) || !Number.isFinite(bounds.minY)) return null
  return bounds
}

/** DXF 图元 → SVG：几何放进翻转 Y 的组里保持 CAD 方向，文字在画布坐标里单独摆放 */
function buildDxfSvg(entities, truncated) {
  const bounds = dxfBounds(entities)
  if (!bounds) return null
  let width = bounds.maxX - bounds.minX
  let height = bounds.maxY - bounds.minY
  if (!(width > 0)) {
    bounds.minX -= 0.5
    bounds.maxX += 0.5
    width = 1
  }
  if (!(height > 0)) {
    bounds.minY -= 0.5
    bounds.maxY += 0.5
    height = 1
  }
  const scale = Math.min(
    (CANVAS_WIDTH - CANVAS_PADDING * 2) / width,
    (CANVAS_HEIGHT - CANVAS_PADDING * 2) / height,
  )
  if (!Number.isFinite(scale) || scale <= 0) return null
  const translateX = CANVAS_PADDING - scale * bounds.minX
  const translateY = CANVAS_PADDING + scale * bounds.maxY
  const screenX = (x) => translateX + scale * x
  const screenY = (y) => translateY - scale * y
  const strokeWidth = 0.9 / scale
  const pathParts = []
  const circles = []
  const labels = []
  for (const entity of entities) {
    switch (entity.type) {
      case 'LINE':
        pathParts.push('M' + formatNumber(entity.x1) + ' ' + formatNumber(entity.y1)
          + 'L' + formatNumber(entity.x2) + ' ' + formatNumber(entity.y2))
        break
      case 'LWPOLYLINE':
      case 'POLYLINE':
      case 'SPLINE': {
        if (!entity.points.length) break
        const points = entity.points
        let data = 'M' + formatNumber(points[0][0]) + ' ' + formatNumber(points[0][1])
        for (let index = 1; index < points.length; index += 1) {
          data += 'L' + formatNumber(points[index][0]) + ' ' + formatNumber(points[index][1])
        }
        if (entity.closed) data += 'Z'
        pathParts.push(data)
        break
      }
      case 'CIRCLE':
        circles.push('<circle cx="' + formatNumber(entity.cx) + '" cy="' + formatNumber(entity.cy) + '" r="' + formatNumber(entity.r) + '"/>')
        break
      case 'ARC': {
        const startAngle = normalizeDegrees(entity.startAngle)
        const sweep = arcSweep(entity.startAngle, entity.endAngle)
        if (sweep >= 359.99) {
          circles.push('<circle cx="' + formatNumber(entity.cx) + '" cy="' + formatNumber(entity.cy) + '" r="' + formatNumber(entity.r) + '"/>')
          break
        }
        const start = arcPoint(entity.cx, entity.cy, entity.r, startAngle)
        const end = arcPoint(entity.cx, entity.cy, entity.r, startAngle + sweep)
        const largeArc = sweep > 180 ? 1 : 0
        pathParts.push('M' + formatNumber(start[0]) + ' ' + formatNumber(start[1])
          + 'A' + formatNumber(entity.r) + ' ' + formatNumber(entity.r) + ' 0 ' + largeArc + ' 1 '
          + formatNumber(end[0]) + ' ' + formatNumber(end[1]))
        break
      }
      case 'TEXT':
      case 'MTEXT': {
        const insertX = Number.isFinite(entity.ax) ? entity.ax : entity.x
        const insertY = Number.isFinite(entity.ay) ? entity.ay : entity.y
        if (!Number.isFinite(insertX) || !Number.isFinite(insertY)) break
        const x = screenX(insertX)
        const y = screenY(insertY)
        const rotation = Number(entity.rotation) || 0
        const transform = Math.abs(rotation) > 0.01
          ? ' transform="rotate(' + formatNumber(-rotation) + ' ' + formatNumber(x) + ' ' + formatNumber(y) + ')"'
          : ''
        labels.push('<text x="' + formatNumber(x) + '" y="' + formatNumber(y) + '" fill="' + TEXT_COLOR + '"' + transform + '>'
          + escapeXml(entity.text) + '</text>')
        break
      }
      default:
        break
    }
  }
  const parts = []
  parts.push('<g transform="translate(' + formatNumber(translateX) + ' ' + formatNumber(translateY) + ') scale('
    + formatNumber(scale) + ' ' + formatNumber(-scale) + ')" fill="none" stroke="' + STROKE_COLOR
    + '" stroke-width="' + formatNumber(strokeWidth) + '" stroke-linecap="round" stroke-linejoin="round">')
  if (pathParts.length) parts.push('<path d="' + pathParts.join('') + '"/>')
  if (circles.length) parts.push(circles.join(''))
  parts.push('</g>')
  if (labels.length) {
    parts.push('<g font-family="' + SAMPLE_FONT + '" font-size="9">')
    parts.push(labels.join(''))
    parts.push('</g>')
  }
  return wrapSvg(parts, truncated ? '图元过多，预览为截断版本' : '')
}

/** 等轴测投影：X/Y 轴各转 30 度，Z 轴朝屏幕上方 */
function projectIso(x, y, z) {
  const cosine = Math.cos(Math.PI / 6)
  const sine = Math.sin(Math.PI / 6)
  return [(x - y) * cosine, (x + y) * sine - z]
}

function boundsOfPoints(points) {
  const bounds = createBounds()
  for (const point of points) extendBounds(bounds, point[0], point[1])
  if (!Number.isFinite(bounds.minX) || !Number.isFinite(bounds.minY)) return null
  return bounds
}

/** 适配画布：把投影后的包围盒等比缩放到指定留白内 */
function fitProjection(points, padding) {
  const bounds = boundsOfPoints(points)
  if (!bounds) return null
  let width = bounds.maxX - bounds.minX
  let height = bounds.maxY - bounds.minY
  if (!(width > 0)) width = 1
  if (!(height > 0)) height = 1
  const scale = Math.min(
    (CANVAS_WIDTH - padding.left - padding.right) / width,
    (CANVAS_HEIGHT - padding.top - padding.bottom) / height,
  )
  if (!Number.isFinite(scale) || scale <= 0) return null
  const offsetX = padding.left + ((CANVAS_WIDTH - padding.left - padding.right) - width * scale) / 2
  const offsetY = padding.top + ((CANVAS_HEIGHT - padding.top - padding.bottom) - height * scale) / 2
  return {
    scale,
    map(point) {
      return [
        offsetX + (point[0] - bounds.minX) * scale,
        offsetY + (point[1] - bounds.minY) * scale,
      ]
    },
  }
}

function boundsFromTriangles(triangles) {
  const bounds = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity }
  for (const triangle of triangles) {
    for (const vertex of triangle) {
      for (const [key, value] of [['minX', vertex[0]], ['maxX', vertex[0]], ['minY', vertex[1]], ['maxY', vertex[1]], ['minZ', vertex[2]], ['maxZ', vertex[2]]]) {
        const lower = key.startsWith('min')
        if (!Number.isFinite(value)) continue
        if (lower ? value < bounds[key] : value > bounds[key]) bounds[key] = value
      }
    }
  }
  if (!Number.isFinite(bounds.minX) || !Number.isFinite(bounds.minY) || !Number.isFinite(bounds.minZ)) return null
  return bounds
}

function normalizeVector(vector) {
  const length = Math.sqrt(vector[0] * vector[0] + vector[1] * vector[1] + vector[2] * vector[2]) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

function shadeColor(first, second, third) {
  const ux = second[0] - first[0]
  const uy = second[1] - first[1]
  const uz = second[2] - first[2]
  const vx = third[0] - first[0]
  const vy = third[1] - first[1]
  const vz = third[2] - first[2]
  const normal = normalizeVector([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx])
  const light = normalizeVector([0.4, 0.55, 0.75])
  const intensity = 0.45 + 0.55 * Math.abs(normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2])
  const red = Math.round(148 * intensity)
  const green = Math.round(163 * intensity)
  const blue = Math.round(184 * intensity)
  return 'rgb(' + red + ',' + green + ',' + blue + ')'
}

/** 三角网格 → 等轴测着色 SVG（画家算法，按深度从远到近绘制） */
function buildShadedMeshSvg(triangles, options = {}) {
  if (!Array.isArray(triangles) || !triangles.length) return null
  const bounds = options.bounds || boundsFromTriangles(triangles)
  if (!bounds) return null
  const corners = []
  for (let index = 0; index < 8; index += 1) {
    corners.push(projectIso(
      (index & 1) ? bounds.maxX : bounds.minX,
      (index & 2) ? bounds.maxY : bounds.minY,
      (index & 4) ? bounds.maxZ : bounds.minZ,
    ))
  }
  const projection = fitProjection(corners, { left: 80, right: 80, top: 96, bottom: 74 })
  if (!projection) return null
  const faces = []
  for (const triangle of triangles) {
    if (!triangle || triangle.length !== 3) continue
    const screen = triangle.map((vertex) => projection.map(projectIso(vertex[0], vertex[1], vertex[2])))
    const depth = (triangle[0][0] + triangle[0][1] + triangle[0][2]
      + triangle[1][0] + triangle[1][1] + triangle[1][2]
      + triangle[2][0] + triangle[2][1] + triangle[2][2]) / 3
    faces.push({ depth, screen, color: shadeColor(triangle[0], triangle[1], triangle[2]) })
  }
  if (!faces.length) return null
  faces.sort((left, right) => left.depth - right.depth)
  const polygons = faces.map((face) => '<polygon points="'
    + face.screen.map((point) => formatNumber(point[0]) + ',' + formatNumber(point[1])).join(' ')
    + '" fill="' + face.color + '" stroke="' + face.color + '" stroke-width="0.25" stroke-linejoin="round"/>')
  const parts = ['<g>' + polygons.join('') + '</g>']
  const header = []
  if (options.title) {
    header.push('<text x="' + CANVAS_PADDING + '" y="38" font-size="13" fill="' + TEXT_COLOR + '">' + escapeXml(options.title) + '</text>')
  }
  if (options.subtitle) {
    header.push('<text x="' + CANVAS_PADDING + '" y="64" font-size="18" fill="' + STROKE_COLOR + '">' + escapeXml(options.subtitle) + '</text>')
  }
  if (header.length) parts.unshift('<g font-family="' + SAMPLE_FONT + '">' + header.join('') + '</g>')
  return wrapSvg(parts, options.caption || '')
}

/** STL 三角面片 → 等轴测着色 SVG */
function buildStlSvg(parsed) {
  return buildShadedMeshSvg(parsed.triangles, {
    title: 'STL 网格预览',
    subtitle: parsed.total ? '三角面 ' + parsed.total + ' 个' : '',
    caption: '按实际三角网格抽样展示'
      + (parsed.total && parsed.sampled ? '（抽样 ' + parsed.sampled + ' / ' + parsed.total + ' 个三角面）' : ''),
  })
}

function normalizeHintSize(value) {
  if (value === null || value === undefined) return null
  let numbers = null
  if (Array.isArray(value)) {
    numbers = value.slice(0, 3).map((item) => Number(item))
  } else if (typeof value === 'number') {
    numbers = [value, value, value]
  } else if (typeof value === 'string') {
    const matched = value.match(/-?\d+(?:\.\d+)?/g) || []
    numbers = matched.slice(0, 3).map((item) => Number(item))
  } else if (typeof value === 'object') {
    const pick = (keys) => {
      for (const key of keys) {
        const number = Number(value[key])
        if (Number.isFinite(number) && number > 0) return number
      }
      return 0
    }
    numbers = [
      pick(['x', 'width', 'w', 'length', 'dx']),
      pick(['y', 'height', 'h', 'dy']),
      pick(['z', 'depth', 'thickness', 'd', 'dz']),
    ]
  }
  if (!numbers || numbers.length < 3) return null
  for (const number of numbers) {
    if (!Number.isFinite(number) || number <= 0) return null
  }
  return numbers
}

function formatDimension(value) {
  return formatNumber(value)
}

/** STEP/STP 不解析 B-rep，只按 hint.size 画外包尺寸立方体，避免假装成真实几何 */
function buildStepSvg(hint) {
  const dims = normalizeHintSize(hint ? hint.size : null)
  const dx = dims ? dims[0] : 1
  const dy = dims ? dims[1] : 1
  const dz = dims ? dims[2] : 1
  const corners = []
  for (let index = 0; index < 8; index += 1) {
    corners.push([
      (index & 1) ? dx : 0,
      (index & 2) ? dy : 0,
      (index & 4) ? dz : 0,
    ])
  }
  const projected = corners.map((corner) => projectIso(corner[0], corner[1], corner[2]))
  const projection = fitProjection(projected, { left: 80, right: 80, top: 96, bottom: 74 })
  if (!projection) return null
  const screen = projected.map((point) => projection.map(point))
  const edges = []
  for (let index = 0; index < 8; index += 1) {
    for (const bit of [1, 2, 4]) {
      if ((index & bit) === 0) edges.push([index, index | bit])
    }
  }
  const parts = []
  parts.push('<polygon points="' + [4, 5, 7, 6].map((index) => formatNumber(screen[index][0]) + ',' + formatNumber(screen[index][1])).join(' ')
    + '" fill="#f8fafc" stroke="none"/>')
  const edgeData = []
  for (const [from, to] of edges) {
    edgeData.push('M' + formatNumber(screen[from][0]) + ' ' + formatNumber(screen[from][1])
      + 'L' + formatNumber(screen[to][0]) + ' ' + formatNumber(screen[to][1]))
  }
  parts.push('<path d="' + edgeData.join('') + '" fill="none" stroke="' + AUX_COLOR
    + '" stroke-width="1.2" stroke-dasharray="7 5" stroke-linejoin="round"/>')
  const labelParts = []
  if (dims) {
    const pushLabel = (fromIndex, toIndex, text, offset) => {
      const from = screen[fromIndex]
      const to = screen[toIndex]
      const x = (from[0] + to[0]) / 2 + offset[0]
      const y = (from[1] + to[1]) / 2 + offset[1]
      labelParts.push('<text x="' + formatNumber(x) + '" y="' + formatNumber(y) + '" text-anchor="middle" fill="#475569">' + escapeXml(text) + '</text>')
    }
    pushLabel(0, 1, 'X ' + formatDimension(dx) + ' mm', [0, 18])
    pushLabel(0, 2, 'Y ' + formatDimension(dy) + ' mm', [0, 18])
    pushLabel(0, 4, 'Z ' + formatDimension(dz) + ' mm', [-22, -6])
  }
  const legendParts = []
  legendParts.push('<text x="' + CANVAS_PADDING + '" y="38" font-size="13" fill="' + TEXT_COLOR + '">STEP 外包尺寸示意</text>')
  legendParts.push('<text x="' + CANVAS_PADDING + '" y="64" font-size="18" fill="' + STROKE_COLOR + '">'
    + escapeXml(dims ? formatDimension(dx) + ' × ' + formatDimension(dy) + ' × ' + formatDimension(dz) + ' mm' : '尺寸未知') + '</text>')
  parts.push('<g font-family="' + SAMPLE_FONT + '">' + legendParts.join('') + '</g>')
  if (labelParts.length) parts.push('<g font-family="' + SAMPLE_FONT + '" font-size="12">' + labelParts.join('') + '</g>')
  return wrapSvg(parts, 'STEP 仅显示外包尺寸示意，真实几何请在右侧 3D 查看')
}

function imageSignature(buffer, ext) {
  if (!buffer || !buffer.length) return false
  switch (ext) {
    case 'png':
      return buffer.length > 8 && buffer[0] === 0x89 && buffer.toString('latin1', 1, 4) === 'PNG'
    case 'jpg':
    case 'jpeg':
      return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
    case 'gif':
      return buffer.length > 6 && buffer.toString('latin1', 0, 3) === 'GIF'
    case 'bmp':
      return buffer.length > 2 && buffer[0] === 0x42 && buffer[1] === 0x4d
    case 'webp':
      return buffer.length > 12 && buffer.toString('latin1', 0, 4) === 'RIFF'
        && buffer.toString('latin1', 8, 12) === 'WEBP'
    default:
      return false
  }
}

function readJpegSize(buffer) {
  let offset = 2
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = buffer[offset + 1]
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    const length = buffer.readUInt16BE(offset + 2)
    if (length < 2) return null
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isFrame) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) }
    }
    offset += 2 + length
  }
  return null
}

function readWebpSize(buffer) {
  if (buffer.length < 30) return null
  const chunk = buffer.toString('latin1', 12, 16)
  if (chunk === 'VP8X') {
    return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) }
  }
  if (chunk === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff }
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return null
}

/** 从文件头读图片像素尺寸，只用于给渲染层预留比例，拿不到就不返回宽高 */
function readImageSize(buffer, ext) {
  try {
    if (ext === 'png') {
      if (buffer.length < 24) return null
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
    }
    if (ext === 'gif') {
      if (buffer.length < 10) return null
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) }
    }
    if (ext === 'bmp') {
      if (buffer.length < 26) return null
      return { width: buffer.readInt32LE(18), height: Math.abs(buffer.readInt32LE(22)) }
    }
    if (ext === 'jpg' || ext === 'jpeg') return readJpegSize(buffer)
    if (ext === 'webp') return readWebpSize(buffer)
    return null
  } catch {
    return null
  }
}

function readSvgSize(head) {
  const match = /<svg\b[^>]*>/i.exec(head)
  if (!match) return null
  const tag = match[0]
  const read = (name) => {
    const found = new RegExp(name + '\\s*=\\s*["\']([0-9.]+)(?:px)?["\']', 'i').exec(tag)
    if (!found) return null
    const number = Number(found[1])
    return Number.isFinite(number) && number > 0 ? number : null
  }
  const width = read('width')
  const height = read('height')
  if (!width || !height) return null
  return { width, height }
}

function runCommand(command, args, timeoutMs) {
  return new Promise((resolve) => {
    execFile(command, args, {
      timeout: Math.max(1000, Math.min(MAX_TIMEOUT_MS, timeoutMs)),
      maxBuffer: CHILD_MAX_BUFFER,
      encoding: 'utf8',
      windowsHide: true,
    }, (error, stdout, stderr) => {
      resolve({
        error: error || null,
        stdout: typeof stdout === 'string' ? stdout : '',
        stderr: typeof stderr === 'string' ? stderr : '',
      })
    })
  })
}

function withDeadline(promise, timeoutMs) {
  let timer = null
  const guard = new Promise((resolve) => {
    timer = setTimeout(() => resolve(DEADLINE_SENTINEL), timeoutMs)
  })
  return Promise.race([promise, guard])
    .then((value) => (value === DEADLINE_SENTINEL ? null : value))
    .finally(() => { if (timer) clearTimeout(timer) })
}

function bodyByteSize(body) {
  if (!body) return 0
  if (typeof body === 'string') return Buffer.byteLength(body)
  if (Buffer.isBuffer(body)) return body.length
  return 0
}

/**
 * 创建知识库文件预览渲染器
 * @param {object} [options] pythonPath / timeoutMs / maxOutputBytes / cacheDir
 * @returns {{ generate: Function, status: Function }}
 */
function createPreviewRenderer(options = {}) {
  const settings = {
    pythonPath: typeof options.pythonPath === 'string' ? options.pythonPath.trim() : '',
    timeoutMs: clampInt(options.timeoutMs, DEFAULT_TIMEOUT_MS, 1000, MAX_TIMEOUT_MS),
    maxOutputBytes: clampInt(options.maxOutputBytes, DEFAULT_MAX_OUTPUT_BYTES, 1024, MAX_OUTPUT_BYTES_CAP),
    cacheDir: typeof options.cacheDir === 'string' && options.cacheDir.trim() ? path.resolve(options.cacheDir.trim()) : '',
  }
  const cache = new Map()
  let cacheBytes = 0
  const pdftoppmState = { done: false, tool: '' }
  const pythonState = { done: false, path: '' }
  const modelPythonState = { done: false, path: '' }

  function cacheDelete(key) {
    const entry = cache.get(key)
    if (!entry) return
    cacheBytes -= entry.size
    cache.delete(key)
  }

  function cacheGet(key) {
    const entry = cache.get(key)
    if (!entry) return null
    cache.delete(key)
    cache.set(key, entry)
    return entry.result
  }

  function cachePut(key, result) {
    const size = bodyByteSize(result && result.body)
    if (size > CACHE_MAX_BODY_BYTES) return
    if (cache.has(key)) cacheDelete(key)
    cache.set(key, { result, size })
    cacheBytes += size
    while (cache.size > CACHE_MAX_ENTRIES || cacheBytes > CACHE_MAX_BYTES) {
      const oldest = cache.keys().next()
      if (oldest.done) break
      cacheDelete(oldest.value)
    }
  }

  function getPdftoppm() {
    if (pdftoppmState.done) return pdftoppmState.tool
    pdftoppmState.done = true
    const directories = []
    const pushDir = (value) => {
      if (typeof value !== 'string') return
      const trimmed = value.trim()
      if (trimmed && !directories.includes(trimmed)) directories.push(trimmed)
    }
    for (const entry of String(process.env.PATH || '').split(path.delimiter)) pushDir(entry)
    for (const entry of PDFTOPPM_DIRS) pushDir(entry)
    for (const directory of directories) {
      const candidate = path.join(directory, 'pdftoppm')
      try {
        fs.accessSync(candidate, fs.constants.X_OK)
        pdftoppmState.tool = candidate
        return candidate
      } catch {
        continue
      }
    }
    return ''
  }

  function probePython() {
    if (pythonState.done) return pythonState.path
    pythonState.done = true
    const candidates = []
    const push = (value) => {
      if (typeof value !== 'string') return
      const trimmed = value.trim()
      if (trimmed && !candidates.includes(trimmed)) candidates.push(trimmed)
    }
    push(settings.pythonPath)
    push(process.env.PLANB_KB_PYTHON)
    for (const candidate of PYTHON_CANDIDATES) push(candidate)
    for (const candidate of candidates) {
      try {
        execFileSync(candidate, PYTHON_PROBE_ARGS, {
          timeout: PYTHON_PROBE_TIMEOUT,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
        pythonState.path = candidate
        return candidate
      } catch {
        continue
      }
    }
    pythonState.path = ''
    return ''
  }

  /** 查找装有 OCP 的 Python：CAD 插件环境或显式 CAD/知识库 Python 路径，找不到返回空 */
  function probeModelPython() {
    if (modelPythonState.done) return modelPythonState.path
    modelPythonState.done = true
    const candidates = []
    const push = (value) => {
      if (typeof value !== 'string') return
      const trimmed = value.trim()
      if (trimmed && !candidates.includes(trimmed)) candidates.push(trimmed)
    }
    push(process.env.PLANB_CAD_PYTHON)
    push(process.env.PLANB_CADQUERY_PYTHON)
    push(settings.pythonPath)
    push(process.env.PLANB_KB_PYTHON)
    for (const candidate of PYTHON_CANDIDATES) push(candidate)
    for (const candidate of candidates) {
      try {
        execFileSync(candidate, OCP_PROBE_ARGS, {
          timeout: OCP_PROBE_TIMEOUT,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
        modelPythonState.path = candidate
        return candidate
      } catch {
        continue
      }
    }
    modelPythonState.path = ''
    return ''
  }

  function createTempDir(label) {
    const roots = []
    if (settings.cacheDir) roots.push(settings.cacheDir)
    roots.push(path.join(os.tmpdir(), 'planb-kb-preview'))
    for (const root of roots) {
      try {
        fs.mkdirSync(root, { recursive: true })
        return fs.mkdtempSync(path.join(root, label + '-' + process.pid + '-'))
      } catch {
        continue
      }
    }
    return ''
  }

  function removeDir(directory) {
    if (!directory) return
    try { fs.rm(directory, { recursive: true, force: true }, () => {}) } catch { /* 临时目录清理失败可以忽略 */ }
  }

  function readRasterPreview(file) {
    let stat = null
    try { stat = fs.statSync(file) } catch { return null }
    if (!stat.isFile() || stat.size <= 0 || stat.size > settings.maxOutputBytes) return null
    let body = null
    try { body = fs.readFileSync(file) } catch { return null }
    const size = readImageSize(body, 'png')
    const result = { contentType: 'image/png', body, kind: 'pdf-raster' }
    if (size) {
      result.width = size.width
      result.height = size.height
    }
    return result
  }

  async function renderPdfWithPdftoppm(resolved, tempDir, deadline) {
    const tool = getPdftoppm()
    if (!tool) return null
    const outputBase = path.join(tempDir, PDF_RENDER_TARGET)
    const outcome = await runCommand(tool, [
      '-png', '-r', String(PDF_DPI), '-f', '1', '-l', '1', resolved, outputBase,
    ], deadline - Date.now())
    if (outcome.error) return null
    let names = []
    try {
      names = fs.readdirSync(tempDir).filter((name) => name.toLowerCase().endsWith('.png')).sort()
    } catch {
      return null
    }
    if (!names.length) return null
    return readRasterPreview(path.join(tempDir, names[0]))
  }

  async function renderPdfWithQuartz(resolved, tempDir, deadline) {
    if (!fs.existsSync(SCRIPT_PDF)) return null
    const python = probePython()
    if (!python) return null
    const output = path.join(tempDir, 'quartz.png')
    const request = JSON.stringify({ path: resolved, out: output, dpi: PDF_DPI, page: 1 })
    const outcome = await runCommand(python, [SCRIPT_PDF, request], deadline - Date.now())
    if (outcome.error) return null
    let hasResult = false
    for (const line of String(outcome.stdout || '').split(/\r?\n/)) {
      if (line.startsWith(PREVIEW_RESULT_PREFIX)) hasResult = true
    }
    if (!hasResult && !fs.existsSync(output)) return null
    return readRasterPreview(output)
  }

  async function buildPdfPreview(resolved, deadline) {
    const tempDir = createTempDir('pdf')
    if (!tempDir) return null
    try {
      const rasterized = await renderPdfWithPdftoppm(resolved, tempDir, deadline)
      if (rasterized) return rasterized
      if (Date.now() >= deadline) return null
      return await renderPdfWithQuartz(resolved, tempDir, deadline)
    } finally {
      removeDir(tempDir)
    }
  }

  function buildPngPreview(resolved, ext, stat) {
    if (stat.size > settings.maxOutputBytes) return null
    let body = null
    try { body = fs.readFileSync(resolved) } catch { return null }
    if (body.length > settings.maxOutputBytes) return null
    if (!imageSignature(body, ext)) return null
    const result = { contentType: IMAGE_MIME[ext], body, kind: 'image' }
    const size = readImageSize(body, ext)
    if (size && size.width > 0 && size.height > 0) {
      result.width = size.width
      result.height = size.height
    }
    return result
  }

  function buildSvgFilePreview(resolved, stat) {
    if (stat.size > settings.maxOutputBytes) return null
    let body = null
    try { body = fs.readFileSync(resolved) } catch { return null }
    if (!body.length || body.length > settings.maxOutputBytes) return null
    const head = body.subarray(0, 8192).toString('utf8')
    if (!/<svg\b/i.test(head)) return null
    const result = { contentType: 'image/svg+xml', body, kind: 'svg-vector' }
    const size = readSvgSize(head)
    if (size) {
      result.width = size.width
      result.height = size.height
    }
    return result
  }

  async function buildDxfPreview(resolved, deadline) {
    const state = await parseDxfFile(resolved, deadline)
    if (!state || state.timedOut) return null
    if (!state.entities.length) return null
    const svg = buildDxfSvg(state.entities, state.truncated)
    if (!svg) return null
    const result = {
      contentType: 'image/svg+xml',
      body: svg,
      kind: 'dxf-vector',
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
    }
    if (state.truncated) result.note = '图元过多，预览为截断版本'
    return result
  }

  function parseBinaryStl(resolved, deadline) {
    let buffer = null
    try { buffer = fs.readFileSync(resolved) } catch { return null }
    if (buffer.length < 84) return null
    const declared = buffer.readUInt32LE(80)
    const available = Math.floor((buffer.length - 84) / 50)
    const total = Math.min(declared > 0 ? declared : available, available)
    if (total <= 0) return null
    const bounds = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity }
    const wanted = new Set()
    const sampleCount = Math.min(MAX_TRIANGLES, total)
    const step = total / sampleCount
    for (let index = 0; index < sampleCount; index += 1) {
      wanted.add(Math.min(total - 1, Math.floor(index * step)))
    }
    const triangles = []
    for (let index = 0; index < total; index += 1) {
      if ((index & 0x3fff) === 0 && Date.now() > deadline) return null
      const base = 84 + index * 50 + 12
      const vertices = []
      for (let vertex = 0; vertex < 3; vertex += 1) {
        const offset = base + vertex * 12
        const x = buffer.readFloatLE(offset)
        const y = buffer.readFloatLE(offset + 4)
        const z = buffer.readFloatLE(offset + 8)
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue
        vertices.push([x, y, z])
        if (x < bounds.minX) bounds.minX = x
        if (y < bounds.minY) bounds.minY = y
        if (z < bounds.minZ) bounds.minZ = z
        if (x > bounds.maxX) bounds.maxX = x
        if (y > bounds.maxY) bounds.maxY = y
        if (z > bounds.maxZ) bounds.maxZ = z
      }
      if (wanted.has(index) && vertices.length === 3) triangles.push(vertices)
    }
    if (!triangles.length || !Number.isFinite(bounds.minX)) return null
    return { triangles, bounds, total, sampled: triangles.length }
  }

  async function parseAsciiStl(resolved, deadline) {
    const passOne = { facets: 0, lines: 0, bounds: { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity }, timedOut: false }
    const ok = await readFileLines(resolved, {}, (rawLine) => {
      passOne.lines += 1
      if ((passOne.lines & 0x3fff) === 0 && Date.now() > deadline) {
        passOne.timedOut = true
        return false
      }
      const line = rawLine.trim()
      if (line.startsWith('facet')) passOne.facets += 1
      if (!line.startsWith('vertex ')) return true
      const parts = line.split(/\s+/)
      if (parts.length < 4) return true
      const x = Number(parts[1])
      const y = Number(parts[2])
      const z = Number(parts[3])
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return true
      if (x < passOne.bounds.minX) passOne.bounds.minX = x
      if (y < passOne.bounds.minY) passOne.bounds.minY = y
      if (z < passOne.bounds.minZ) passOne.bounds.minZ = z
      if (x > passOne.bounds.maxX) passOne.bounds.maxX = x
      if (y > passOne.bounds.maxY) passOne.bounds.maxY = y
      if (z > passOne.bounds.maxZ) passOne.bounds.maxZ = z
      return true
    })
    if (!ok || passOne.timedOut) return null
    if (!Number.isFinite(passOne.bounds.minX)) return null
    const total = passOne.facets
    if (total <= 0) return null
    const sampleCount = Math.min(MAX_TRIANGLES, total)
    const step = total / sampleCount
    const wanted = new Set()
    for (let index = 0; index < sampleCount; index += 1) {
      wanted.add(Math.min(total - 1, Math.floor(index * step)))
    }
    const triangles = []
    let facetIndex = -1
    let vertices = []
    let timedOut = false
    const okSecond = await readFileLines(resolved, {}, (rawLine) => {
      const line = rawLine.trim()
      if (line.startsWith('facet')) {
        facetIndex += 1
        vertices = []
        if ((facetIndex & 0x3fff) === 0 && Date.now() > deadline) {
          timedOut = true
          return false
        }
        return true
      }
      if (line.startsWith('vertex') && wanted.has(facetIndex)) {
        const parts = line.split(/\s+/)
        if (parts.length >= 4) {
          const x = Number(parts[1])
          const y = Number(parts[2])
          const z = Number(parts[3])
          if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) vertices.push([x, y, z])
        }
      }
      if (line.startsWith('endfacet') && wanted.has(facetIndex) && vertices.length === 3) {
        triangles.push(vertices)
        vertices = []
      }
      return true
    })
    if (!okSecond || timedOut || !triangles.length) return null
    return { triangles, bounds: passOne.bounds, total, sampled: triangles.length }
  }

  /**
   * 判断 STL 是二进制还是 ASCII
   * 二进制靠 84 + 50 * 三角形数 与文件大小比对；ASCII 不保证以 solid 开头，
   * 所以再扫前 512 字节里的 facet/vertex/endsolid 关键字，避免把文本格式当二进制
   */
  function isBinaryStl(head, fileSize) {
    if (fileSize < 84) return false
    const declared = head.length >= 84 ? head.readUInt32LE(80) : 0
    if (declared > 0) {
      const expected = 84 + declared * 50
      if (Math.abs(fileSize - expected) <= 1024) return true
    }
    const sample = head.subarray(0, Math.min(head.length, 4096)).toString('latin1').toLowerCase()
    if (/(facet|vertex|endfacet|endsolid|outer loop)/.test(sample)) return false
    return declared > 0
  }

  async function buildStlPreview(resolved, deadline, stat) {
    if (stat.size > MAX_STL_BYTES) return null
    const head = readHead(resolved, 4096)
    const binary = isBinaryStl(head, stat.size)
    let parsed = binary ? parseBinaryStl(resolved, deadline) : await parseAsciiStl(resolved, deadline)
    // 判断失手时用另一种解析再兜一次：ASCII 的头部可以是任意文本，二进制也可能被尾部附加数据干扰
    if (!parsed) parsed = binary ? await parseAsciiStl(resolved, deadline) : parseBinaryStl(resolved, deadline)
    if (!parsed) return null
    const svg = buildStlSvg(parsed)
    if (!svg) return null
    return {
      contentType: 'image/svg+xml',
      body: svg,
      kind: 'stl-mesh',
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      note: '按实际三角网格抽样展示，不是完整网格',
    }
  }

  function parseModelOutput(stdout) {
    const lines = String(stdout || '').split(/\r?\n/)
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      const line = lines[index]
      if (!line || !line.startsWith(MODEL_RESULT_PREFIX)) continue
      try {
        return JSON.parse(line.slice(MODEL_RESULT_PREFIX.length).trim())
      } catch {
        return null
      }
    }
    return null
  }

  function trianglesFromPositions(positions) {
    const triangles = []
    for (let index = 0; index + 8 < positions.length; index += 9) {
      const vertices = []
      let valid = true
      for (let vertex = 0; vertex < 3; vertex += 1) {
        const base = index + vertex * 3
        const point = [Number(positions[base]), Number(positions[base + 1]), Number(positions[base + 2])]
        if (!point.every(Number.isFinite)) { valid = false; break }
        vertices.push(point)
      }
      if (valid) triangles.push(vertices)
    }
    return triangles
  }

  function runModelPreview(python, resolved, ext, deadline) {
    return new Promise((resolve) => {
      if (!python) { resolve(null); return }
      const remaining = Math.max(1000, deadline - Date.now())
      execFile(python, [SCRIPT_MODEL, resolved, ext, String(MODEL_PREVIEW_BUDGET)], {
        timeout: remaining,
        maxBuffer: 32 * 1024 * 1024,
        encoding: 'utf8',
        windowsHide: true,
      }, (error, stdout) => {
        if (error) { resolve(null); return }
        const result = parseModelOutput(stdout)
        if (!result || result.ok !== true || !Array.isArray(result.positions) || result.positions.length < 9) {
          resolve(null)
          return
        }
        resolve(result)
      })
    })
  }

  async function buildModelMeshPreview(resolved, ext, deadline) {
    const python = probeModelPython()
    if (!python) return null
    const mesh = await runModelPreview(python, resolved, ext, deadline)
    if (!mesh) return null
    const triangles = trianglesFromPositions(mesh.positions)
    if (!triangles.length) return null
    const isStep = ext === 'step' || ext === 'stp'
    const dims = Array.isArray(mesh.bbox) && mesh.bbox.length === 3
      ? mesh.bbox.map((value) => formatDimension(Number(value))).join(' × ') + ' mm'
      : ''
    const svg = buildShadedMeshSvg(triangles, {
      title: (isStep ? 'STEP' : 'IGES') + ' 模型预览',
      subtitle: dims,
      caption: '按实际几何网格化展示（' + mesh.triangles + ' 个三角面'
        + (Number(mesh.sampledEvery) > 1 ? '，每 ' + mesh.sampledEvery + ' 个取 1' : '') + '；复杂装配为抽样示意）',
    })
    if (!svg) return null
    return {
      contentType: 'image/svg+xml',
      body: svg,
      kind: isStep ? 'step-mesh' : 'iges-mesh',
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      note: '按实际几何网格化预览；复杂模型为抽样示意，精确尺寸请在右侧 3D 查看',
    }
  }

  async function buildStepPreview(resolved, deadline, hint) {
    const mesh = await buildModelMeshPreview(resolved, 'step', deadline)
    if (mesh) return mesh
    const svg = buildStepSvg(hint)
    if (!svg) return null
    return {
      contentType: 'image/svg+xml',
      body: svg,
      kind: 'step-bbox',
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      note: '本机没有可用的 OCP/Python，STEP 只能显示外包尺寸示意；真实几何请在右侧 3D 查看',
    }
  }

  async function buildIgesPreview(resolved, deadline) {
    return buildModelMeshPreview(resolved, 'iges', deadline)
  }

  function timeoutForExt(ext) {
    const base = settings.timeoutMs
    if (ext === 'pdf') return Math.min(MAX_TIMEOUT_MS, Math.max(base, PDF_TIMEOUT_MS))
    if (ext === 'step' || ext === 'stp' || ext === 'iges' || ext === 'igs') return Math.min(MAX_TIMEOUT_MS, Math.max(base, STEP_TIMEOUT_MS))
    return base
  }

  function hintCacheKey(hint, ext) {
    if (ext !== 'step' && ext !== 'stp') return ''
    try {
      const size = hint && hint.size
      if (size === null || size === undefined) return ''
      if (typeof size === 'object') {
        return JSON.stringify(size, Array.isArray(size) ? undefined : Object.keys(size).sort())
      }
      return String(size)
    } catch {
      return ''
    }
  }

  async function runGeneration(resolved, ext, hint, deadline, stat) {
    switch (ext) {
      case 'dxf':
        return buildDxfPreview(resolved, deadline)
      case 'pdf':
        return buildPdfPreview(resolved, deadline)
      case 'svg':
        return buildSvgFilePreview(resolved, stat)
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'webp':
      case 'gif':
      case 'bmp':
        return buildPngPreview(resolved, ext, stat)
      case 'stl':
        return buildStlPreview(resolved, deadline, stat)
      case 'step':
      case 'stp':
        return buildStepPreview(resolved, deadline, hint)
      case 'iges':
      case 'igs':
        return buildIgesPreview(resolved, deadline)
      default:
        return null
    }
  }

  async function generate(absPath, ext, hint = {}) {
    const target = typeof absPath === 'string' ? absPath.trim() : ''
    if (!target) return null
    const resolved = path.resolve(target)
    const normalizedExt = normalizeExtension(ext, resolved)
    if (!SUPPORTED_EXTENSIONS.has(normalizedExt)) return null
    // DWG 不做原生解析，交给宿主改用同名 DXF/PDF 兜底
    if (normalizedExt === 'dwg') return null
    let stat = null
    try { stat = await fs.promises.stat(resolved) } catch { return null }
    if (!stat.isFile() || stat.size <= 0) return null
    const cacheKey = [resolved, String(stat.mtimeMs), String(stat.size), normalizedExt, hintCacheKey(hint, normalizedExt)].join('|')
    const cached = cacheGet(cacheKey)
    if (cached) return cached
    const timeoutMs = timeoutForExt(normalizedExt)
    const deadline = Date.now() + timeoutMs
    let result = null
    try {
      // 先吞掉生成 Promise 的异常，避免超时判定后迟到的 rejection 变成未处理拒绝
      const task = Promise.resolve()
        .then(() => runGeneration(resolved, normalizedExt, hint || {}, deadline, stat))
        .catch(() => null)
      result = await withDeadline(task, timeoutMs)
    } catch {
      result = null
    }
    if (!result) return null
    cachePut(cacheKey, result)
    return result
  }

  function status() {
    return {
      pdftoppm: getPdftoppm(),
      python: probePython(),
      modelPython: probeModelPython(),
      pdfScript: fs.existsSync(SCRIPT_PDF),
      modelScript: fs.existsSync(SCRIPT_MODEL),
      cacheEntries: cache.size,
    }
  }

  return { generate, status }
}

module.exports = { createPreviewRenderer }
