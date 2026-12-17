/**
 * iuniva CAD 转换插件 —— 宿主半部。
 *
 * 3D → 2D：把 STEP / IGES / STL 转成正式工程图页（SVG / DXF / PNG / PDF / DWG），
 * 由 OCCT HLR 生成真实隐藏线，并带标题栏、图框与逐零件图页；2D → 3D 则把
 * DXF / DWG / PDF / SVG / PNG / JPG 的闭合轮廓按厚度拉伸成 STEP / STL / PNG。
 *
 * 输入可以是工作区相对路径，也可以是只读绝对路径（Composer 上传文件位于
 * PlanbHome/uploads/<timestamp>-name）；输出与临时文件始终限制在当前会话工作区。
 *
 * 信任边界：宿主半部属于可信代码（docs/插件开发/兼容层.md）。转换本身运行在
 * 最小环境的 Python 子进程里（不传 API Key 与代理凭据），并设有超时。
 */
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TOOL_3D_TO_2D = 'cad_3d_to_2d'
const TOOL_2D_TO_3D = 'cad_2d_to_3d'
const TOOL_REFERENCE = 'cad_convert_reference'

const INPUT_3D_EXTENSIONS = new Set(['.step', '.stp', '.iges', '.igs', '.stl'])
const INPUT_2D_EXTENSIONS = new Set([
  '.dxf', '.dwg', '.pdf', '.svg',
  '.png', '.jpg', '.jpeg', '.bmp', '.tif', '.tiff', '.webp',
])
const FORMATS_3D_TO_2D = new Set(['svg', 'dxf', 'png', 'pdf', 'dwg'])
const FORMATS_2D_TO_3D = new Set(['step', 'stl', 'png'])
const VIEW_NAMES = new Set(['front', 'top', 'right', 'left', 'back', 'bottom', 'iso'])
const DEFAULT_VIEWS = ['front', 'top', 'right']
const SHEET_MODES = new Set(['views', 'combined', 'six', 'parts', 'auto'])
const PAPERS = new Set(['auto', 'A4', 'A3', 'A2', 'A1', 'A0'])
const ORIENTATIONS = new Set(['landscape', 'portrait'])
const MAX_INPUT_BYTES = 200 * 1024 * 1024
const MAX_OUTPUT_FILE_BYTES = 120 * 1024 * 1024
const DEFAULT_TIMEOUT_SECONDS = 180
const MAX_TIMEOUT_SECONDS = 600
const DEFAULT_OUTPUT_SUBDIR = 'cad-convert'

const PYTHON_CANDIDATES = [
  process.env.PLANB_CAD_CONVERT_PYTHON,
  '/opt/anaconda3/bin/python3',
  'python', 'python3', 'py',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
].filter((candidate) => typeof candidate === 'string' && candidate.trim() !== '')

let detectedPython = null

function pluginLogger(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function childEnv() {
  const env = {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: process.env.HOME || os.homedir(),
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
  }
  if (process.platform === 'win32') {
    env.USERPROFILE = process.env.USERPROFILE || env.HOME
    env.TEMP = process.env.TEMP || os.tmpdir()
    env.TMP = process.env.TMP || os.tmpdir()
  }
  return env
}

function probePython(command) {
  try {
    const probe = spawnSync(command, ['-c', 'import importlib.util as u, sys; mods=["cadquery","OCP","ezdxf","PIL"]; sys.exit(0 if all(u.find_spec(m) for m in mods) else 1)'], {
      timeout: 60000,
      env: childEnv(),
      encoding: 'utf8',
      windowsHide: true,
    })
    return probe.status === 0
  } catch {
    return false
  }
}

/** 找到第一个能导入 cadquery + OCP + ezdxf + Pillow 的 Python，结果按进程缓存。 */
function resolvePython(config, logger) {
  if (detectedPython !== null) return detectedPython
  const configured = config && typeof config.pythonPath === 'string' ? config.pythonPath.trim() : ''
  const candidates = configured !== ''
    ? [configured, ...PYTHON_CANDIDATES.filter((candidate) => candidate !== configured)]
    : PYTHON_CANDIDATES
  for (const candidate of candidates) {
    if (probePython(candidate)) {
      detectedPython = candidate
      logger.info('CAD 转换 Python 环境已就绪', { python: candidate })
      return candidate
    }
  }
  logger.warn('未找到同时包含 cadquery/OCP/ezdxf/Pillow 的 Python', { tried: candidates })
  return null
}

function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))
}

function safeName(input, fallback) {
  const base = typeof input === 'string' && input.trim() !== '' ? input.trim() : fallback
  const cleaned = String(base || 'convert')
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')
    .replace(/^[._]+/, '')
    .slice(0, 64)
  return cleaned === '' ? 'convert' : cleaned
}

function safeSubdir(input) {
  const raw = typeof input === 'string' && input.trim() !== '' ? input.trim() : DEFAULT_OUTPUT_SUBDIR
  const normalized = raw.replace(/\\/g, '/').replace(/^\/+/, '').split('/')
    .filter((part) => part !== '' && part !== '.').join('/')
  if (normalized === '' || normalized.split('/').some((part) => part === '..')) return DEFAULT_OUTPUT_SUBDIR
  return normalized
}

function clampTimeout(config, args) {
  const raw = typeof args.timeoutSeconds === 'number' && Number.isFinite(args.timeoutSeconds)
    ? args.timeoutSeconds
    : Number(config && config.timeoutSeconds)
  if (!Number.isFinite(raw)) return DEFAULT_TIMEOUT_SECONDS
  return Math.min(MAX_TIMEOUT_SECONDS, Math.max(10, Math.round(raw)))
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return (index === 0 ? String(Math.round(value)) : value.toFixed(1)) + ' ' + units[index]
}

function tail(text, max) {
  const value = typeof text === 'string' ? text : ''
  const limit = typeof max === 'number' ? max : 4000
  return value.length > limit ? '…' + value.slice(-limit) : value
}

function bboxLine(bbox) {
  if (!bbox || typeof bbox !== 'object') return null
  const x = Number(bbox.x)
  const y = Number(bbox.y)
  const z = Number(bbox.z)
  if (![x, y, z].every((value) => Number.isFinite(value))) return null
  return '包围盒：' + Math.round(x * 100) / 100 + ' × ' + Math.round(y * 100) / 100 + ' × ' + Math.round(z * 100) / 100 + ' mm'
}

/**
 * 解析工具输入路径。
 *
 * 相对路径按会话工作区解析，且必须留在工作区内；绝对路径只放行只读访问
 * （Composer 上传文件位于工作区之外的 PlanbHome/uploads）。两者都必须存在、
 * 是普通文件、命中扩展名白名单，并小于 MAX_INPUT_BYTES。
 */
function resolveInput(raw, workspacePath, allowedExtensions) {
  const source = typeof raw === 'string' ? raw.trim() : ''
  if (source === '') throw new Error('缺少参数：path（工作区相对路径或可读绝对路径）')
  const absolute = path.isAbsolute(source)
  let workspaceRoot = ''
  if (!absolute) {
    if (workspacePath === '') throw new Error('缺少会话工作区，无法解析相对路径；请改用绝对路径')
    try {
      workspaceRoot = fs.realpathSync(workspacePath)
    } catch {
      workspaceRoot = workspacePath
    }
  }
  const candidate = absolute ? path.resolve(source) : path.resolve(workspacePath, source)
  let realPath
  try {
    realPath = fs.realpathSync(candidate)
  } catch {
    throw new Error('输入文件不存在或不可读：' + source)
  }
  if (!absolute && !isInside(workspaceRoot, realPath)) {
    throw new Error('相对路径不能超出当前工作区：' + source + '。外部文件（例如 Composer 上传的附件）请直接使用其绝对路径。')
  }
  let stat
  try {
    stat = fs.statSync(realPath)
  } catch {
    throw new Error('无法读取输入文件：' + source)
  }
  if (!stat.isFile()) throw new Error('输入不是普通文件：' + source)
  if (stat.size <= 0) throw new Error('输入文件为空：' + source)
  if (stat.size > MAX_INPUT_BYTES) {
    throw new Error('输入文件超过上限 ' + formatBytes(MAX_INPUT_BYTES) + '（当前 ' + formatBytes(stat.size) + '）：' + source)
  }
  const ext = path.extname(realPath).toLowerCase()
  if (!allowedExtensions.has(ext)) {
    throw new Error('不支持的文件类型 ' + ext + '；支持：' + [...allowedExtensions].join(' / ') + '（' + source + '）')
  }
  return { path: realPath, mode: absolute ? 'absolute' : 'workspace', bytes: stat.size, ext, source }
}

function resolveOutputDir(workspacePath, config) {
  const subdir = safeSubdir(config && config.outputSubdir)
  const outDir = path.resolve(workspacePath, subdir)
  if (!isInside(workspacePath, outDir)) throw new Error('输出目录不在会话工作区内，已拒绝写入')
  fs.mkdirSync(outDir, { recursive: true })
  return outDir
}

function readResultLine(stdout) {
  const lines = String(stdout || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]
    if (!line.startsWith('PLANB_CAD_CONVERT_RESULT ')) continue
    try {
      return JSON.parse(line.slice('PLANB_CAD_CONVERT_RESULT '.length))
    } catch {
      return null
    }
  }
  return null
}

async function runProcess(command, args, options) {
  return await new Promise((resolve) => {
    let stdout = ''
    let stderr = ''
    let timedOut = false
    let settled = false
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    const cap = (chunk, current) => (current.length > 2500000 ? current : current + chunk.toString('utf8'))
    if (child.stdout) child.stdout.on('data', (chunk) => { stdout = cap(chunk, stdout) })
    if (child.stderr) child.stderr.on('data', (chunk) => { stderr = cap(chunk, stderr) })
    if (child.stdin) {
      child.stdin.on('error', () => undefined)
      try {
        child.stdin.write(String(options.input || '') + '\n')
        child.stdin.end()
      } catch {}
    }
    const timer = setTimeout(() => {
      timedOut = true
      try { child.kill('SIGKILL') } catch {}
    }, options.timeoutMs)
    const onAbort = () => { try { child.kill('SIGKILL') } catch {} }
    if (options.signal) options.signal.addEventListener('abort', onAbort, { once: true })
    const finish = (code, signal) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (options.signal) options.signal.removeEventListener('abort', onAbort)
      resolve({ code, signal, stdout, stderr, timedOut })
    }
    child.on('error', (error) => {
      stderr += '\n' + String(error && error.message ? error.message : error)
      finish(null, null)
    })
    child.on('close', (code, signal) => finish(code, signal))
  })
}

function normalizeViews(input) {
  const requested = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : []
  const views = []
  for (const item of requested) {
    const value = String(item).trim().toLowerCase()
    if (VIEW_NAMES.has(value) && !views.includes(value)) views.push(value)
  }
  return views.length > 0 ? views : DEFAULT_VIEWS.slice()
}

function normalizeFormats3d(input, fallbackInput) {
  const raw = input !== undefined && input !== null
    ? input
    : (typeof fallbackInput === 'string' && fallbackInput.trim() !== '' ? [fallbackInput] : ['svg'])
  const requested = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []
  const formats = []
  for (const item of requested) {
    const value = String(item).trim().toLowerCase().replace(/^\./, '')
    if (!FORMATS_3D_TO_2D.has(value)) {
      throw new Error('format 无效：' + item + '；cad_3d_to_2d 支持 ' + [...FORMATS_3D_TO_2D].join(' / '))
    }
    if (!formats.includes(value)) formats.push(value)
  }
  return formats.length > 0 ? formats : ['svg']
}

function normalizeFormats2d(input, fallbackInput) {
  const raw = input !== undefined && input !== null
    ? input
    : (typeof fallbackInput === 'string' && fallbackInput.trim() !== '' ? [fallbackInput] : ['step', 'stl', 'png'])
  const requested = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []
  const formats = []
  for (const item of requested) {
    let value = String(item).trim().toLowerCase().replace(/^\./, '')
    if (value === 'stp') value = 'step'
    if (FORMATS_2D_TO_3D.has(value) && !formats.includes(value)) formats.push(value)
  }
  if (Array.isArray(requested) && requested.length > 0 && formats.length === 0) {
    throw new Error('formats 无效；cad_2d_to_3d 支持 step / stl / png')
  }
  return formats.length > 0 ? formats : ['step', 'stl', 'png']
}

function kindForFormat(format) {
  const key = String(format || '').toLowerCase()
  if (key === 'png' || key === 'svg' || key === 'jpg' || key === 'jpeg') return 'image'
  if (key === 'pdf') return 'pdf'
  if (key === 'dxf' || key === 'step' || key === 'stp' || key === 'iges' || key === 'igs' || key === 'dwg') return 'drawing'
  return 'other'
}

function pickDeliverable(files, tool) {
  const priority = tool === TOOL_3D_TO_2D
    ? ['png', 'pdf', 'svg', 'dxf', 'dwg']
    : ['png', 'step', 'stp', 'stl']
  let chosen = null
  for (const format of priority) {
    chosen = files.find((file) => file.format === format)
    if (chosen !== undefined) break
  }
  if (!chosen) chosen = files[0]
  return chosen
}

function buildDeliverable(file, name, summary, tool) {
  const relative = path.basename(file.path)
  const id = 'cad-convert-' + crypto.createHash('sha1').update(relative + ':' + file.bytes).digest('hex').slice(0, 12)
  let defaultDescription
  if (tool === TOOL_3D_TO_2D) {
    defaultDescription = name + ' · 正式工程图（' + file.format.toUpperCase() + '）'
  } else {
    defaultDescription = name + ' · 3D 实体（' + file.format.toUpperCase() + '）'
  }
  return {
    id,
    name: relative,
    path: file.path,
    kind: kindForFormat(file.format),
    size: file.bytes,
    createdAt: Date.now(),
    description: summary || defaultDescription,
  }
}

function validateOutputFiles(payload, workspacePath, outDir) {
  const rawFiles = Array.isArray(payload.files) ? payload.files : []
  const files = []
  for (const file of rawFiles) {
    if (!file || typeof file.path !== 'string') continue
    const resolved = path.resolve(file.path)
    try {
      const stat = fs.statSync(resolved)
      if (!stat.isFile()) continue
      if (stat.size <= 0 || stat.size > MAX_OUTPUT_FILE_BYTES) continue
      if (!isInside(workspacePath, resolved) || !isInside(outDir, resolved)) continue
      files.push({
        format: String(file.format || path.extname(resolved).slice(1)).toLowerCase(),
        path: resolved,
        bytes: stat.size,
        page: Number(file.page || 0) || undefined,
        pages: Number(file.pages || 0) || undefined,
      })
    } catch {}
  }
  return files
}

function filesLines(workspacePath, files) {
  return files.map((file) => {
    const relative = path.relative(workspacePath, file.path).split(path.sep).join('/')
    return '· ' + relative + ' (' + file.format.toUpperCase() + ', ' + formatBytes(file.bytes) + ')'
  })
}

function payloadError(payload, fallback) {
  const message = typeof payload.error === 'string' && payload.error !== '' ? payload.error : fallback
  const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((item) => typeof item === 'string' && item !== '') : []
  const errors = Array.isArray(payload.errors) ? payload.errors.filter((item) => typeof item === 'string' && item !== '') : []
  const extra = [...warnings, ...errors]
  return extra.length > 0 ? message + '\n' + extra.map((item) => '· ' + item).join('\n') : message
}

function missingPythonError() {
  return '未找到可用的 CAD 转换 Python 环境（需要 cadquery / OCP / ezdxf / Pillow）。'
    + '默认使用 /opt/anaconda3/bin/python3，也可在插件设置里填写 Python 解释器路径，'
    + '或设置环境变量 PLANB_CAD_CONVERT_PYTHON。'
}

function optionalArgs(args) {
  const keys = [
    'sheet', 'paper', 'orientation', 'drawingScale', 'title', 'drawingNumber', 'revision',
    'date', 'projection', 'includeHidden', 'includeDimensions', 'includeBalloons', 'includeParts', 'maxParts', 'partViews',
    'template', 'company', 'material', 'processFlow', 'preparedBy', 'verifiedBy', 'approvedBy',
    'subtitle', 'weight', 'designer', 'checker', 'approver', 'process', 'standardizer', 'stage',
    'page', 'dpi', 'pixelSize', 'rasterMode', 'threshold', 'pdfMode', 'pdfScale',
    'unitScale', 'minAreaMm2', 'precisionMm',
    'region', 'layers', 'blocks', 'preview', 'allowLarge', 'maxEntities', 'maxContours',
    'gapToleranceMm', 'maxChains',
    'assembly', 'clearanceMm', 'clearanceMode', 'groupBy', 'maxInstances',
  ]
  const extra = {}
  for (const key of keys) {
    if (args[key] !== undefined) extra[key] = args[key]
  }
  return extra
}

/**
 * 2D 输入的拆图检测：返回视图/图框/标题栏与推荐主视图。
 * 只读调用 view_detect.py；检测失败不阻断转换，由调用方降级并提示。
 */
async function runViewDetect(python, pluginDir, inputPath) {
  const scriptPath = path.join(pluginDir, 'host', 'view_detect.py')
  if (!fs.existsSync(scriptPath)) return { ok: false, reason: '插件缺少 host/view_detect.py' }
  const run = await runProcess(python, [scriptPath, JSON.stringify({ path: inputPath })], {
    timeoutMs: 120000,
    maxBuffer: 16 * 1024 * 1024,
    env: childEnv(),
  })
  const stdout = String(run.stdout || '')
  const line = stdout.split(/\r?\n/).reverse().find((entry) => entry.startsWith('PLANB_VIEW_DETECT_RESULT '))
  if (!line) {
    return { ok: false, reason: '拆图检测没有返回结果' + (run.stderr ? '：' + tail(run.stderr, 300) : '') }
  }
  try {
    return JSON.parse(line.slice('PLANB_VIEW_DETECT_RESULT '.length))
  } catch (error) {
    return { ok: false, reason: '拆图检测结果无法解析：' + String(error) }
  }
}

/** 解析 view 参数：auto/largest 自动选主视图、数字选第 N 个视图、all 强制整图。 */
function normalizeViewArg(raw) {
  if (raw === undefined || raw === null || raw === '') return { mode: 'auto' }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw >= 1 ? { mode: 'index', index: Math.round(raw) } : { mode: 'invalid' }
  }
  const text = String(raw).trim().toLowerCase()
  if (text === 'all' || text === '*') return { mode: 'all' }
  if (text === 'auto' || text === 'largest' || text === 'main') return { mode: 'auto' }
  const numeric = Number(text)
  if (Number.isFinite(numeric) && numeric >= 1) return { mode: 'index', index: Math.round(numeric) }
  return { mode: 'invalid', raw: String(raw) }
}

function describeDetectedViews(detection) {
  const views = Array.isArray(detection.views) ? detection.views : []
  const labels = views.map((view) => '第' + view.index + '个 ' + view.widthMm + '×' + view.heightMm + ' mm' + (view.circles ? '（' + view.circles + ' 个圆孔）' : ''))
  return labels.join('；')
}

/** 转换失败时给可执行的下一步，避免只抛 Python traceback。 */
function conversionSuggestion(errorText) {
  const text = String(errorText || '')
  const tips = []
  if (/EPERM|EACCES|Permission|permission|TCC/i.test(text)) {
    tips.push('输出/临时目录被系统拒绝写入（macOS TCC 或沙箱权限）：换一个可写工作区，或授权后重试。')
  }
  if (/DWG|dwg/i.test(text)) tips.push('DWG 需要 ODA File Converter 或 LibreDWG（dwg2dxf）；装好后重试，或让用户先导出 DXF。')
  if (/PDF|fitz|PyMuPDF/i.test(text)) tips.push('PDF 输入需要 PyMuPDF（python3 -m pip install pymupdf）；扫描件请走图片链路。')
  if (/没有可用的输出文件|输出文件|FileNotFound|ENOENT/i.test(text)) {
    tips.push('转换完成但没有可用文件：检查输出目录可写性、磁盘空间；先用 drawing_dxf_extract 验证单文件可解析。')
  }
  if (/没有返回结果|stderr|退出码|崩溃|超时|timeout/i.test(text)) {
    tips.push('runner 没有正常返回通常是 Python 崩溃或超时：先单独跑 drawing_dxf_extract 看提取是否正常，再重试本工具。')
  }
  tips.push('整套 2D 图纸 → 3D 请改用 drawing_reconstruct（确定性重建，带 needsReview 与重投影校验）；本工具只负责单个闭合轮廓拉伸。')
  return tips
}

function outputDirPreview(outDir) {
  try {
    return fs.readdirSync(outDir).filter((name) => !name.startsWith('.')).slice(0, 8)
  } catch {
    return []
  }
}

async function convert3dTo2d(args, runCtx, config, runnerPath, logger) {
  const startedAt = Date.now()
  const workspacePath = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (workspacePath === '') return { ok: false, output: '', error: '缺少会话工作区，无法写入转换结果', durationMs: Date.now() - startedAt }
  if (runCtx && runCtx.permission === 'readonly') {
    return { ok: false, output: '', error: '当前权限模式为只读，无法写入转换结果；请切换到工作区写入模式', durationMs: Date.now() - startedAt }
  }
  try {
    if (!fs.existsSync(runnerPath)) return { ok: false, output: '', error: '插件缺少 runner.py，无法执行转换', durationMs: Date.now() - startedAt }
    const input = resolveInput(args.path, workspacePath, INPUT_3D_EXTENSIONS)
    const formats = normalizeFormats3d(args.formats, args.format)
    const views = normalizeViews(args.views)
    let scale = Number(args.scale)
    if (!Number.isFinite(scale) || scale <= 0) scale = 1
    scale = Math.min(20, Math.max(0.05, scale))
    const sheet = typeof args.sheet === 'string' && SHEET_MODES.has(args.sheet.toLowerCase()) ? args.sheet.toLowerCase() : 'views'
    const paper = typeof args.paper === 'string' && PAPERS.has(args.paper.toUpperCase()) ? args.paper.toUpperCase() : 'auto'
    const orientation = typeof args.orientation === 'string' && ORIENTATIONS.has(args.orientation.toLowerCase())
      ? args.orientation.toLowerCase() : 'landscape'
    const name = safeName(args.name, path.basename(input.path, path.extname(input.path)))
    const summary = typeof args.summary === 'string' && args.summary.trim() !== '' ? args.summary.trim() : ''
    const outDir = resolveOutputDir(workspacePath, config)
    const timeoutMs = clampTimeout(config, args) * 1000
    const python = resolvePython(config, logger)
    if (python === null) return { ok: false, output: '', error: missingPythonError(), durationMs: Date.now() - startedAt }
    const request = {
      op: '3d_to_2d', input: input.path, outDir, name, formats, format: formats[0], views, scale,
      sheet, paper, orientation, ...optionalArgs(args),
    }
    const result = await runProcess(python, [runnerPath], {
      cwd: workspacePath,
      env: childEnv(),
      input: JSON.stringify(request),
      timeoutMs,
      signal: runCtx && runCtx.signal,
    })
    if (result.timedOut) return { ok: false, output: '', error: 'CAD 转换超过 ' + Math.round(timeoutMs / 1000) + ' 秒，已终止', durationMs: Date.now() - startedAt }
    const payload = readResultLine(result.stdout)
    if (payload === null) {
      return {
        ok: false,
        output: tail(result.stdout, 1200),
        error: 'CAD 转换 runner 没有返回结果。\nSTDERR:\n' + tail(result.stderr, 2500),
        durationMs: Date.now() - startedAt,
      }
    }
    if (payload.ok !== true) {
      return { ok: false, output: '', error: payloadError(payload, 'CAD 3D→2D 转换失败'), durationMs: Date.now() - startedAt }
    }
    const files = validateOutputFiles(payload, workspacePath, outDir)
    if (files.length === 0) {
      return { ok: false, output: '', error: '转换完成但没有可用的输出文件（' + payloadError(payload, '未知原因') + '）', durationMs: Date.now() - startedAt }
    }
    const meta = payload.meta && typeof payload.meta === 'object' ? payload.meta : {}
    const viewsMeta = Array.isArray(meta.views) ? meta.views : []
    const viewText = viewsMeta.map((item) => {
      const label = String(item.view || '').toUpperCase()
      return label + ' 可见 ' + Number(item.visible_edges || 0) + ' / 隐藏 ' + Number(item.hidden_edges || 0)
    }).join('；')
    const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((item) => typeof item === 'string' && item !== '') : []
    const lines = [
      '已将「' + name + '」转换为正式 2D 工程图纸（' + formats.map((item) => item.toUpperCase()).join(' / ') + '，OCP HLR 真隐藏线）',
      ...filesLines(workspacePath, files),
      '',
      '来源：' + String(meta.source_format || '').toUpperCase() + ' · 单位 mm · 比例 ' + scale
        + (meta.drawing_scale ? ' · 图纸比例 ' + meta.drawing_scale : ''),
    ]
    if (Number.isFinite(Number(meta.precision_mm))) {
      lines.push('精度：HLR 曲线自适应离散，最大弦高偏差 ' + Number(meta.precision_mm) + ' mm（可用 precisionMm 调整）')
    }
    if (meta.paper) {
      lines.push('图幅：' + meta.paper + ' ' + String(meta.orientation || 'landscape')
        + ' · 共 ' + Number(meta.pages || 1) + ' 页'
        + (Number(meta.solid_count || 0) > 1 ? ' · ' + Number(meta.solid_count) + ' 个实体/零件分图' : ''))
    }
    if (meta.drawing_number) {
      lines.push('图号：' + meta.drawing_number + ' · 版本 ' + String(meta.revision || 'A')
        + ' · 日期 ' + String(meta.date || '') + ' · 标题 ' + String(meta.title || name))
    }
    const bbox = bboxLine(meta.bbox)
    if (bbox) lines.push(bbox)
    if (viewText !== '') lines.push('视图：' + viewText)
    if (meta.visible_edges !== undefined) {
      lines.push('合计可见边 ' + meta.visible_edges + ' 条 / 隐藏边 ' + (meta.hidden_edges || 0) + ' 条' + (Number(meta.hidden_edges || 0) === 0 ? '（该视角下隐藏线与可见线重合）' : ''))
    }
    if (warnings.length > 0) lines.push('', '提示：', ...warnings.map((item) => '· ' + item))
    if (input.mode === 'absolute') lines.push('', '输入使用绝对路径（只读），输出已写入当前会话工作区。')
    lines.push('', '图纸含图框、标题栏（来源/单位/比例/日期/图号/页码）与视图标签；'
      + (formats.includes('pdf') ? 'PDF 为矢量正式图纸。' : 'SVG/PNG 可直接在右侧预览中打开。'))
    const deliverable = buildDeliverable(pickDeliverable(files, TOOL_3D_TO_2D), name, summary, TOOL_3D_TO_2D)
    logger.info('CAD 3D→2D 转换完成', { name, formats, views, sheet, inputMode: input.mode, workspace: workspacePath })
    return { ok: true, output: lines.join('\n'), durationMs: Date.now() - startedAt, deliverable }
  } catch (error) {
    return { ok: false, output: '', error: 'CAD 3D→2D 转换失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - startedAt }
  }
}

async function convert2dTo3d(args, runCtx, config, runnerPath, logger) {
  const startedAt = Date.now()
  const workspacePath = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (workspacePath === '') return { ok: false, output: '', error: '缺少会话工作区，无法写入转换结果', durationMs: Date.now() - startedAt }
  if (runCtx && runCtx.permission === 'readonly') {
    return { ok: false, output: '', error: '当前权限模式为只读，无法写入转换结果；请切换到工作区写入模式', durationMs: Date.now() - startedAt }
  }
  try {
    if (!fs.existsSync(runnerPath)) return { ok: false, output: '', error: '插件缺少 runner.py，无法执行转换', durationMs: Date.now() - startedAt }
    const input = resolveInput(args.path, workspacePath, INPUT_2D_EXTENSIONS)
    let thickness = Number(args.thickness)
    if (!Number.isFinite(thickness) || thickness <= 0) thickness = 3
    thickness = Math.min(10000, Math.max(0.01, thickness))
    const formats = normalizeFormats2d(args.formats, args.format)
    const name = safeName(args.name, path.basename(input.path, path.extname(input.path)))
    const summary = typeof args.summary === 'string' && args.summary.trim() !== '' ? args.summary.trim() : ''
    const outDir = resolveOutputDir(workspacePath, config)
    const timeoutMs = clampTimeout(config, args) * 1000
    const python = resolvePython(config, logger)
    if (python === null) return { ok: false, output: '', error: missingPythonError(), durationMs: Date.now() - startedAt }
    // 写盘预检：输出目录不可写时直接给出可执行建议，而不是让 runner 在深路径里抛 EPERM。
    try {
      fs.accessSync(outDir, fs.constants.W_OK)
    } catch (error) {
      return {
        ok: false, output: '',
        error: '输出目录不可写（' + String(error && error.message || error) + '）：' + outDir
          + '\n下一步：换一个可写工作区，或在 macOS「系统设置 → 隐私与安全性」中允许 iuniva 访问该目录后重试。',
        durationMs: Date.now() - startedAt,
      }
    }
    // 拆图检测：整页图纸（多视图/图框/标题栏）默认不再全图拉伸，只取推荐主视图；
    // PDF 无法安全裁切视图，检测到多视图时明确拒绝并提示 drawing_reconstruct。
    const guardNotes = []
    const detectPluginDir = path.dirname(path.dirname(runnerPath))
    let effectiveRegion = Array.isArray(args.region) && args.region.length === 4 ? args.region.map((value) => Number(value)) : null
    if (['.dxf', '.dwg', '.pdf'].includes(input.ext)) {
      const detection = await runViewDetect(python, detectPluginDir, input.path)
      if (detection.ok === true) {
        const multiView = detection.multiView === true || detection.viewCount > 1
        const hasFrame = Boolean(detection.frame || detection.titleBlock)
        if (multiView || hasFrame) {
          const selection = normalizeViewArg(args.view)
          if (selection.mode === 'invalid') {
            return {
              ok: false, output: '', durationMs: Date.now() - startedAt,
              error: 'view 参数无效：' + String(selection.raw) + '。可传数字（第 N 个视图）、"auto" 或 "all"。\n检测到的视图：'
                + describeDetectedViews(detection) + '\n推荐：整套图纸 → 3D 请用 drawing_reconstruct；只取一个视图可传 view=2 或 region=[x0,y0,x1,y1]。',
            }
          }
          if (selection.mode === 'all') {
            effectiveRegion = null
            guardNotes.push('已按 view=all 显式要求整图拉伸：图纸含 ' + detection.viewCount + ' 个视图' + (hasFrame ? '与图框/标题栏' : '') + '，结果可能不适用于零件级 3D。')
          } else if (effectiveRegion !== null) {
            guardNotes.push('已按显式 region 裁切：图纸含 ' + detection.viewCount + ' 个视图' + (hasFrame ? '与图框/标题栏' : '') + '，只转换选区。')
          } else if (input.ext === '.pdf') {
            return {
              ok: false, output: '', durationMs: Date.now() - startedAt,
              error: '检测到整页 PDF 图纸（' + detection.viewCount + ' 个视图' + (hasFrame ? '，含图框/标题栏' : '') + '），已拒绝整页拉伸。\n检测到的视图：'
                + describeDetectedViews(detection)
                + '\n下一步：① 整套图纸 → 3D 用 drawing_reconstruct（确定性重建，输出 STEP/STL + 重投影校验）；'
                + '② 只取某个视图时传 region=[x0,y0,x1,y1]（PDF 图纸坐标）；③ 确认要整页轮廓时显式传 view="all"。',
            }
          } else {
            const views = Array.isArray(detection.views) ? detection.views : []
            const selected = selection.mode === 'index'
              ? views.find((view) => view.index === selection.index)
              : views.find((view) => view.index === detection.recommendedView) || views[0]
            if (!selected) {
              return {
                ok: false, output: '', durationMs: Date.now() - startedAt,
                error: 'view=' + String(args.view) + ' 超出检测到的视图数量（共 ' + views.length + ' 个）。\n检测到的视图：'
                  + describeDetectedViews(detection) + '\n推荐用 drawing_reconstruct 做整套图纸重建。',
              }
            }
            effectiveRegion = selected.bbox
            guardNotes.push(
              '检测到整页图纸（' + detection.viewCount + ' 个视图' + (hasFrame ? '，含图框/标题栏' : '') + '）：默认只拉伸'
              + (selected.roleHint === 'front' ? '推荐主视图' : '最大视图') + '（第 ' + selected.index + ' 个，'
              + selected.widthMm + ' × ' + selected.heightMm + ' mm）；整页拉伸会混入图框/其它视图，已自动裁切。'
              + '整套图纸 → 3D 请优先用 drawing_reconstruct；要整页轮廓请显式传 view="all"。'
            )
          }
        } else {
          guardNotes.push('拆图检测：只有 1 个视图且无图框，按单轮廓拉伸处理。')
        }
      } else {
        guardNotes.push('拆图检测不可用（' + String(detection.reason || '未知原因') + '）：按原有整图路径处理；整套图纸建议改用 drawing_reconstruct。')
      }
    }
    const request = {
      op: args.assembly === true ? '2d_to_assembly' : '2d_to_3d',
      input: input.path, outDir, name, thickness, formats, format: formats[0],
      ...optionalArgs(args),
    }
    if (effectiveRegion !== null) request.region = effectiveRegion
    else delete request.region
    const result = await runProcess(python, [runnerPath], {
      cwd: workspacePath,
      env: childEnv(),
      input: JSON.stringify(request),
      timeoutMs,
      signal: runCtx && runCtx.signal,
    })
    if (result.timedOut) {
      return {
        ok: false, output: '',
        error: 'CAD 转换超过 ' + Math.round(timeoutMs / 1000) + ' 秒被终止。\n'
          + conversionSuggestion('timeout').map((tip) => '· ' + tip).join('\n'),
        durationMs: Date.now() - startedAt,
      }
    }
    const payload = readResultLine(result.stdout)
    if (payload === null) {
      const stderrSummary = tail(result.stderr, 1200) || '（空）'
      const stdoutSummary = tail(result.stdout, 600) || '（空）'
      const errorText = 'CAD 转换 runner 没有返回结果（退出码 ' + String(result.code) + (result.signal ? '，信号 ' + result.signal : '') + '）。'
        + '\nSTDERR 摘要：\n' + stderrSummary
        + '\nSTDOUT 摘要：\n' + stdoutSummary
        + '\n下一步：\n' + conversionSuggestion(stderrSummary + ' ' + stdoutSummary).map((tip) => '· ' + tip).join('\n')
      return { ok: false, output: '', error: errorText, durationMs: Date.now() - startedAt }
    }
    if (payload.ok !== true) {
      const message = payloadError(payload, 'CAD 2D→3D 转换失败')
      return {
        ok: false, output: '',
        error: message + '\n下一步：\n' + conversionSuggestion(message).map((tip) => '· ' + tip).join('\n'),
        durationMs: Date.now() - startedAt,
      }
    }
    const files = validateOutputFiles(payload, workspacePath, outDir)
    if (files.length === 0) {
      const reported = Array.isArray(payload.files) ? payload.files.length : 0
      const existing = outputDirPreview(outDir)
      return {
        ok: false, output: '',
        error: '转换完成但没有可用的输出文件（runner 报告 ' + reported + ' 个文件，校验后为 0 个：越界/为空/超大或未真正写盘）。\n'
          + '输出目录现有文件：' + (existing.length ? existing.join('、') : '（空）') + '\n'
          + payloadError(payload, '') + '\n下一步：\n'
          + conversionSuggestion('没有可用的输出文件').map((tip) => '· ' + tip).join('\n'),
        durationMs: Date.now() - startedAt,
      }
    }
    const meta = payload.meta && typeof payload.meta === 'object' ? payload.meta : {}
    const stats = payload.stats && typeof payload.stats === 'object' ? payload.stats : {}
    const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((item) => typeof item === 'string' && item !== '') : []
    const closed = Number(stats.closed_contours || 0)
    const open = Number(stats.open_contours || 0)
    const outer = Number(stats.outer_contours || closed)
    const holes = Number(stats.hole_contours || 0)
    const skipped = Number(stats.skipped_entities || 0)
    const lines = [
      '已根据「' + name + '」的 2D 轮廓生成 3D 实体（厚度 ' + thickness + ' mm）',
      ...filesLines(workspacePath, files),
      '',
      '来源：' + String(meta.source_format || '').toUpperCase() + ' · 单位 mm',
    ]
    if (Number.isFinite(Number(meta.precision_mm))) {
      lines.push('精度：轮廓曲线展平/栅格简化容差 ' + Number(meta.precision_mm) + ' mm（可用 precisionMm 调整）')
    }
    const bbox = bboxLine(meta.bbox)
    if (bbox) lines.push(bbox)
    if (Number.isFinite(Number(meta.volume))) lines.push('体积：' + (Math.round(Number(meta.volume) * 100) / 100) + ' mm³')
    if (guardNotes.length > 0) lines.push('', ...guardNotes.map((note) => '注意：' + note))
    lines.push('轮廓统计：闭合 ' + closed + ' 条（外轮廓 ' + outer + ' / 孔 ' + holes + '），开放 ' + open + ' 条已忽略' + (skipped > 0 ? '，跳过 ' + skipped + ' 个实体' : ''))
    if (Number(stats.thin_contours || 0) > 0) lines.push('薄件/小轮廓：' + Number(stats.thin_contours) + ' 条已保留')
    if (Number(stats.gap_tolerance_mm || 0) > 0) lines.push('端点吸附容差：' + Number(stats.gap_tolerance_mm) + ' mm')
    const assembly = meta.assembly && typeof meta.assembly === 'object' ? meta.assembly : null
    if (assembly) {
      lines.push('装配树：' + Number(assembly.instances || 0) + ' 个实例 / ' + Number(assembly.groups || 0) + ' 组（按 ' + String(assembly.clearanceMode || 'stack') + ' 回写间隙 ' + Number(assembly.clearanceMm || 0) + ' mm）')
      lines.push('平面重叠：' + Number(assembly.planarOverlaps || 0) + ' 对；装配树与每件间隙已写入 *-assembly.json')
    }
    const filterParts = []
    if (Array.isArray(meta.region) && meta.region.length === 4) filterParts.push('region ' + JSON.stringify(meta.region))
    if (Array.isArray(meta.layers) && meta.layers.length > 0) filterParts.push('layers ' + meta.layers.join(' / '))
    if (Array.isArray(meta.blocks) && meta.blocks.length > 0) filterParts.push('blocks ' + meta.blocks.join(' / '))
    if (filterParts.length > 0) lines.push('选区：' + filterParts.join('；'))
    if (Array.isArray(meta.drawing_bbox) && meta.drawing_bbox.length === 4) {
      lines.push('图纸范围：[' + meta.drawing_bbox.map((value) => Math.round(Number(value) * 100) / 100).join(', ') + ']')
    }
    if (typeof meta.unit_note === 'string' && meta.unit_note !== '') lines.push(meta.unit_note)
    if (warnings.length > 0) lines.push('', '提示：', ...warnings.map((item) => '· ' + item))
    if (input.mode === 'absolute') lines.push('', '输入使用绝对路径（只读），输出已写入当前会话工作区。')
    const hasSelectionPreview = files.some((file) => /-selection\.png$/i.test(file.path))
    lines.push('', files.some((file) => file.format === 'png')
      ? (hasSelectionPreview
        ? 'PNG 包含等轴测预览与 2D 选区预览；STEP/STL 可用于下游 CAD/CAM。'
        : 'PNG 为等轴测预览；STEP/STL 可用于下游 CAD/CAM。')
      : 'STEP/STL 已写入工作区，可在右侧预览或 CAD 软件中打开。')
    const deliverable = buildDeliverable(pickDeliverable(files, TOOL_2D_TO_3D), name, summary, TOOL_2D_TO_3D)
    logger.info('CAD 2D→3D 转换完成', { name, thickness, closed, open, formats, inputMode: input.mode, workspace: workspacePath })
    return { ok: true, output: lines.join('\n'), durationMs: Date.now() - startedAt, deliverable }
  } catch (error) {
    return { ok: false, output: '', error: 'CAD 2D→3D 转换失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - startedAt }
  }
}

const REFERENCE = [
  'CAD 转换（planb-cad-convert）速查',
  '',
  '两个转换工具：',
  '1) cad_3d_to_2d：STEP / STP / IGES / IGS / STL → 正式 2D 工程图纸（SVG / DXF / PNG / PDF / DWG）。',
  '   - 图纸含图框、分区标记、标题栏（来源/单位/比例/日期/图号/版本/页码）、视图标签和中英文注释。',
  '   - format（单个）或 formats（多个）：svg / dxf / png / pdf / dwg；默认 svg。PDF 为矢量正式图纸。',
  '   - sheet：views（默认，按 views 出图）/ combined（总体三视图 + 总体六视图 + 多实体时每零件分图）/ six（六视图）/ parts（零件分图）/ auto。',
  '   - views：front / top / right / left / back / bottom / iso 任意组合，默认 [front, top, right]。',
  '   - paper：auto / A4 / A3 / A2 / A1 / A0；orientation：landscape / portrait。auto 优先 A4，放不下用 A3。',
  '   - scale：0.05–20 输出缩放倍数；drawingScale：指定图纸比例（如 "1:2" / 2）。放不下时自动降级并提示。',
  '   - precisionMm：HLR 曲线离散最大弦高偏差 mm（默认 0.01）；圆弧/样条越精细采样点越多，直线始终取精确端点。',
  '   - title / drawingNumber / revision / date / projection（third/first）/ includeHidden / includeParts / maxParts / partViews 可覆盖标题栏。',
  '   - 多实体 STEP 通过 XCAF/实体拆分识别零件；combined 模式为每个零件输出独立分图页。',
  '   - 隐藏线来自 OCCT HLR（HLRBRep_Algo + HLRBRep_HLRToShape），真实可见/隐藏线分离。',
  '   - DWG 输出为最佳努力：需要 dxf2dwg / libredwg / ODA；缺少转换器时给出明确提示并可改用 DXF/PDF。',
  '2) cad_2d_to_3d：DXF / DWG / PDF / SVG / PNG / JPG 闭合轮廓 → 拉伸实体（STEP / STL / PNG 预览）。',
  '   - thickness：拉伸厚度 mm（默认 3）；闭合轮廓识别为外轮廓/孔（支持嵌套与多外轮廓布尔合并）。',
  '   - DXF 支持 LWPOLYLINE / POLYLINE / CIRCLE / SPLINE / 闭合路径；DWG 优先用 ODA File Converter 转 DXF（带质量门禁），LibreDWG 仅在产物可读时使用。',
  '   - 总装图请用 region=[x0,y0,x1,y1]（图纸坐标）/ layers / blocks 只选一个视图或零件；整图超过 maxEntities（默认 20000 实体）会直接拒绝。',
  '   - preview=true 额外输出 <name>-selection.png（选中轮廓 + region 框）；maxContours（默认 3000）限制过滤后的闭合轮廓数。',
  '   - assembly=true：按块实例生成装配树（block/layer 分组），每件单独拉伸；clearanceMode=stack 用 Z 偏移回写间隙并输出 *-assembly.json。',
  '   - PDF 读取矢量路径（1 pt = 0.3528 mm），无矢量路径时按指定 DPI 栅格回退；page 可选页码。',
  '   - precisionMm：曲线展平/栅格化简最大偏差 mm（矢量默认 0.005，栅格默认 0.05）；pdfScale 按图纸比例放大（1:2 图纸传 2）。',
  '   - PNG/JPG 支持线稿（封闭区域）与轮廓/剪影两种模式，rasterMode：auto / lineart / silhouette；dpi 或 pixelSize 指定比例。',
  '   - 开放轮廓会计数并在结果里提示忽略；没有闭合轮廓时返回明确错误。',
  '',
  '输入路径：',
  '- 工作区相对路径（如 drawings/part.dxf）或绝对只读路径（如 Composer 上传附件 PlanbHome/uploads/<timestamp>-name.step）。',
  '- 三维 .step/.stp/.iges/.igs/.stl（≤200MB）；二维 .dxf/.dwg/.pdf/.svg/.png/.jpg/.jpeg/.bmp/.tif/.tiff/.webp（≤200MB）。',
  '- 输出只能写当前会话工作区 cad-convert/；输入不会被复制或修改。',
  '',
  '推荐流程：',
  '1) 用户上传 STEP/STL/IGES：cad_3d_to_2d 用 formats ["pdf","svg","dxf","png"] 一次出正式图纸和可编辑图纸；',
  '2) 装配体用 sheet "combined" 同时得到总体三视图、六视图和零件分图；',
  '3) 用户给 DXF/DWG/PDF/PNG 轮廓：cad_2d_to_3d 指定 thickness 生成 STEP/STL + PNG 预览；',
  '4) 交付物卡片自动指向 PNG/PDF/SVG（image/pdf）或 STEP/DXF/DWG（drawing）。',
  '',
  '限制与注意：',
  '- HLR 曲线按 precisionMm 弦高容差自适应离散（默认 0.01 mm）；STL 出图前合并共面三角面；隐藏线数量为 0 时可能是该视角下与可见线重合。',
  '- DWG 输入/输出为最佳努力，依赖本机转换器（dwg2dxf/dxf2dwg/ODA）；失败会返回清晰错误，不静默产出空文件。',
  '- PDF/栅格输入为 best effort：PDF 需矢量闭合路径或清晰线稿；栅格图需封闭、对比清晰的轮廓。',
  '- 2D→3D 假定轮廓闭合且不自交；复杂图纸建议先清理为纯轮廓 DXF/PDF。',
  '- DXF 按 $INSUNITS 换算为 mm；PDF 按 1 pt = 0.3528 mm（pdfScale 调整绘图比例）；SVG 按 width/height 与 viewBox、元素/分组 transform 换算；栅格按 DPI/pixelSize 并做圆拟合。',
  '- 需要 /opt/anaconda3/bin/python3（cadquery/OCP/ezdxf/Pillow）；PDF 输入需 PyMuPDF，栅格需 OpenCV，PDF 输出可选 reportlab。',
].join('\n')

function toolDefinitions() {
  return {
    threeD: {
      name: TOOL_3D_TO_2D,
      description: 'Convert a 3D CAD file (STEP/STP/IGES/IGS/STL) into a formal 2D engineering drawing sheet with frame, title block (source, units, scale, date, drawing number, sheet index) and labelled views. Uses OCCT HLR for true visible/hidden line separation; curves are adaptively discretised to a chord tolerance (precisionMm, default 0.01 mm) and STL coplanar triangles are unified before projection. Outputs SVG, DXF, PNG, PDF and best-effort DWG; sheet modes: views, combined (overall 3-view + 6-view + per-part sheets for multi-solid assemblies), six, parts. Input may be workspace-relative or an absolute read-only path; outputs are written to the session workspace cad-convert/.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Input file: workspace-relative or absolute read-only path. Extensions: .step/.stp/.iges/.igs/.stl.' },
          views: { type: 'array', items: { type: 'string', enum: ['front', 'top', 'right', 'left', 'back', 'bottom', 'iso'] }, description: 'Views to project (default front/top/right).' },
          format: { type: 'string', enum: ['svg', 'dxf', 'png', 'pdf', 'dwg'], description: 'Single output format (default svg). Prefer formats for multiple outputs.' },
          formats: { type: 'array', items: { type: 'string', enum: ['svg', 'dxf', 'png', 'pdf', 'dwg'] }, description: 'Multiple output formats (e.g. ["pdf","svg","dxf"]).' },
          sheet: { type: 'string', enum: ['views', 'combined', 'six', 'parts', 'auto'], description: 'Drawing sheet mode. combined = overall 3-view + 6-view + per-part sheets when multiple solids are present.' },
          paper: { type: 'string', enum: ['auto', 'A4', 'A3', 'A2', 'A1', 'A0'], description: 'Paper size (default auto: A4 if it fits, otherwise A3).' },
          orientation: { type: 'string', enum: ['landscape', 'portrait'], description: 'Paper orientation (default landscape).' },
          scale: { type: 'number', description: 'Output scale multiplier 0.05-20 (default 1). Title block shows the effective drawing scale.' },
          precisionMm: { type: 'number', description: 'HLR curve discretisation chord tolerance in mm (default 0.01, range 0.0005-2). Smaller keeps arcs/splines closer to true geometry with more sampled points.' },
          drawingScale: { type: 'string', description: 'Optional fixed drawing scale such as "1:2" or "2:1"; auto-shinks with a warning if it does not fit.' },
          title: { type: 'string', description: 'Drawing title shown in the title block (default: output name).' },
          drawingNumber: { type: 'string', description: 'Drawing number for the title block (default: auto).' },
          revision: { type: 'string', description: 'Revision code (default A).' },
          date: { type: 'string', description: 'Title block date (default: today, YYYY-MM-DD).' },
          projection: { type: 'string', enum: ['third', 'first'], description: 'Projection convention note (default third).' },
          includeHidden: { type: 'boolean', description: 'Draw HLR hidden lines (default true).' },
          includeParts: { type: 'boolean', description: 'Emit per-part sheets in combined mode (default true when multiple solids).' },
          maxParts: { type: 'number', description: 'Maximum number of per-part sheets (default 16).' },
          partViews: { type: 'array', items: { type: 'string', enum: ['front', 'top', 'right', 'left', 'back', 'bottom', 'iso'] }, description: 'Views used on per-part sheets (default front/top/right/iso).' },
          template: { type: 'string', enum: ['default', 'process'], description: 'Drawing template: default = GB title block; process = 工序指导书 style with right process sidebar, BOM table and bottom title band.' },
          company: { type: 'string', description: 'Company name shown in the title block (default iuniva).' },
          material: { type: 'string', description: 'Material shown in the title block / BOM.' },
          processFlow: { type: 'array', items: { type: 'string' }, description: 'Process steps for the right sidebar, e.g. ["来料检验 (000)","冲压 (010)","包装 (020)"].' },
          preparedBy: { type: 'string', description: 'Prepared-by value in the process template.' },
          verifiedBy: { type: 'string', description: 'Verified-by value in the process template.' },
          approvedBy: { type: 'string', description: 'Approved-by value in the process template.' },
          subtitle: { type: 'string', description: 'Optional subtitle shown below the title.' },
          weight: { type: 'string', description: 'Part weight shown in the title block.' },
          designer: { type: 'string', description: 'Designer shown in the title block.' },
          checker: { type: 'string', description: 'Checker shown in the title block.' },
          approver: { type: 'string', description: 'Approver shown in the title block.' },
          process: { type: 'string', description: 'Process name shown in the title block.' },
          standardizer: { type: 'string', description: 'Standardizer shown in the title block.' },
          stage: { type: 'string', description: 'Stage mark shown in the title block.' },
          name: { type: 'string', description: 'Output base name without extension (default: input file name).' },
          summary: { type: 'string', description: 'One-line description shown on the deliverable card.' },
          timeoutSeconds: { type: 'number', description: 'Optional timeout override in seconds (10-600).' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    twoD: {
      name: TOOL_2D_TO_3D,
      description: 'Extrude 2D profiles into 3D solids. Inputs: DXF (preferred), DWG (via ODA File Converter with LibreDWG fallback), PDF (vector paths with adaptive Bezier flattening, raster fallback), SVG (width/height + viewBox units, element/group transforms and use references honoured), and PNG/JPG/BMP/TIFF/WebP raster (line-art or silhouette with least-squares circle fitting). Closed contours become outer profiles/holes by containment; contours nested inside a hole (islands) become separate solids; LINE/ARC/SPLINE chains, INSERT blocks and HATCH boundaries are reconstructed. Curve flattening/simplification tolerance is controlled by precisionMm (default 0.005 mm vector, 0.05 mm raster); unitScale overrides a missing/wrong DXF unit and pdfScale rescales scaled PDF sheets. Outputs STEP, STL and an isometric PNG preview; thickness is the extrusion height in mm. For assembly drawings use region / layers / blocks to select one view or part; whole drawings above 20000 modelspace entities are rejected unless allowLarge=true. Input may be workspace-relative or an absolute read-only path; outputs are written to the session workspace cad-convert/.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Input 2D file: workspace-relative or absolute read-only path. Extensions: .dxf/.dwg/.pdf/.svg/.png/.jpg/.jpeg/.bmp/.tif/.tiff/.webp. Multi-view sheets (DXF/DWG) are auto-cropped to the recommended main view; multi-view PDFs are rejected unless view="all" or region is given.' },
          view: { type: ['number', 'string'], description: 'View selection for multi-view drawings: a 1-based view index from the auto-detected view list, "auto"/"largest" (recommended main view, default), or "all" (force whole-sheet extrusion, may include the frame/title block and other views).' },
          thickness: { type: 'number', description: 'Extrusion thickness in mm (default 3).' },
          formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'png'] }, description: 'Output formats (default step/stl/png).' },
          page: { type: 'number', description: 'PDF page number to read (default 1).' },
          dpi: { type: 'number', description: 'Raster/PDF-fallback resolution in DPI (default from image metadata or 96; PDF fallback 300).' },
          pixelSize: { type: 'number', description: 'Raster millimetres per pixel override (takes precedence over dpi).' },
          precisionMm: { type: 'number', description: 'Maximum flattening/simplification deviation in mm for 2D contours (default 0.005 for DXF/PDF/SVG, 0.05 for raster, range 0.0005-2). Smaller is more precise with more points.' },
          pdfScale: { type: 'number', description: 'PDF drawing scale factor (default 1, 1 pt = 0.3528 mm as printed). For a 1:2 scaled PDF pass 2 so the solid uses real length.' },
          rasterMode: { type: 'string', enum: ['auto', 'lineart', 'silhouette'], description: 'Raster extraction mode (default auto).' },
          threshold: { type: 'number', description: 'Raster foreground threshold 0-255 (default Otsu).' },
          pdfMode: { type: 'string', enum: ['auto', 'vector', 'raster'], description: 'PDF extraction mode (default auto: vector then raster fallback).' },
          unitScale: { type: 'number', description: 'Optional extra scale multiplier applied to parsed geometry (e.g. 25.4 for an inch DXF whose $INSUNITS is missing). SVG is now converted by width/height and viewBox, so normally leave this unset.' },
          region: {
            type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4,
            description: 'DXF/DWG selection box [x0, y0, x1, y1] in drawing coordinates. Required for assembly drawings: only contours whose centre is inside the box are extruded.',
          },
          layers: {
            type: 'array', items: { type: 'string' },
            description: 'DXF/DWG layer whitelist; only entities on these layers are extruded (block content on layer 0 is kept).',
          },
          blocks: {
            type: 'array', items: { type: 'string' },
            description: 'DXF/DWG block reference whitelist; only these INSERTs (and their content) are extruded, loose modelspace geometry is ignored.',
          },
          preview: { type: 'boolean', description: 'Also write <name>-selection.png showing the selected 2D contours and the region box.' },
          allowLarge: { type: 'boolean', description: 'Bypass the large-drawing guard (default false). Whole-assembly extrusion usually produces unusable geometry.' },
          maxEntities: { type: 'number', description: 'Modelspace entity guard threshold (default 20000). Only applies when no region/layers/blocks filter is given.' },
          maxContours: { type: 'number', description: 'Closed contour cap after filtering (default 3000).' },
          gapToleranceMm: { type: 'number', description: 'Optional endpoint snap tolerance in mm for open LINE/ARC/SPLINE chains (default adaptive by selection size, capped at 1 mm).' },
          maxChains: { type: 'number', description: 'Open-chain cap before stitching (default 6000); lower it if a huge selection is too slow.' },
          assembly: { type: 'boolean', description: 'Build a block-instance assembly tree instead of one merged solid. Each INSERT is extruded separately, grouped by block/layer, and written to <name>-assembly.json.' },
          clearanceMm: { type: 'number', description: 'Assembly clearance in mm (default 0.5). With clearanceMode=stack each instance gets its own Z band to guarantee clearance.' },
          clearanceMode: { type: 'string', enum: ['stack', 'none'], description: 'stack (default): keep XY and offset instances along Z with clearance; none: keep all at Z=0 and report planar overlaps.' },
          groupBy: { type: 'string', enum: ['block', 'layer'], description: 'Assembly tree grouping key (default block).' },
          maxInstances: { type: 'number', description: 'Maximum block instances to include in an assembly (default 100).' },
          name: { type: 'string', description: 'Output base name without extension (default: input file name).' },
          summary: { type: 'string', description: 'One-line description shown on the deliverable card.' },
          timeoutSeconds: { type: 'number', description: 'Optional timeout override in seconds (10-600).' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    reference: {
      name: TOOL_REFERENCE,
      description: 'Return a concise cheat sheet for the CAD conversion tools: supported formats, sheet modes, view names, input path rules, deliverables and known limitations. Call before a non-trivial conversion.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  }
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const logger = pluginLogger(ctx)
  const pluginDir = ctx && typeof ctx.dir === 'string' ? ctx.dir : ''
  const runnerPath = path.join(pluginDir, 'host', 'runner.py')
  const tools = ctx && ctx.tools ? ctx.tools : null
  if (tools === null) {
    logger.warn('CAD 转换插件没有可用的 tools 服务，跳过工具注册')
    return () => undefined
  }
  const definitions = toolDefinitions()
  const disposers = []
  disposers.push(tools.register({
    definition: definitions.threeD,
    run: (args, runCtx) => convert3dTo2d(args || {}, runCtx || {}, settings, runnerPath, logger),
  }))
  disposers.push(tools.register({
    definition: definitions.twoD,
    run: (args, runCtx) => convert2dTo3d(args || {}, runCtx || {}, settings, runnerPath, logger),
  }))
  disposers.push(tools.register({
    definition: definitions.reference,
    run: () => ({ ok: true, output: REFERENCE, durationMs: 0 }),
  }))
  logger.info('CAD 转换工具已注册', { tools: [TOOL_3D_TO_2D, TOOL_2D_TO_3D, TOOL_REFERENCE], pluginDir })
  void Promise.resolve().then(() => {
    const python = resolvePython(settings, logger)
    if (python !== null) logger.info('CAD 转换环境检查通过', { python })
  }).catch(() => undefined)
  return () => {
    for (const dispose of disposers) {
      try { if (typeof dispose === 'function') dispose() } catch {}
    }
  }
}

export default { apply }
