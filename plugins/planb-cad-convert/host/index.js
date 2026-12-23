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

const FORMAT_LABELS = {
  svg: '矢量图纸',
  dxf: '二维图纸',
  png: '预览图',
  pdf: '图纸文件',
  dwg: '图纸文件',
  step: '三维模型',
  stl: '三维模型',
  json: '装配信息',
}
const SOURCE_LABELS = {
  step: '三维模型',
  stp: '三维模型',
  iges: '三维模型',
  igs: '三维模型',
  stl: '三维模型',
  dxf: '二维图纸',
  dwg: '二维图纸',
  svg: '矢量图纸',
  pdf: '图纸文件',
  image: '图片',
}
const VIEW_LABELS = {
  front: '主视图',
  top: '俯视图',
  right: '右视图',
  left: '左视图',
  back: '后视图',
  bottom: '仰视图',
  iso: '轴测图',
}
const ORIENTATION_LABELS = { landscape: '横向', portrait: '纵向' }
const STEM_WORDS = {
  drawing: '图纸', drawings: '图纸', part: '零件', parts: '零件', assembly: '装配',
  assemblies: '装配', bracket: '支架', plate: '板件', sheet: '图纸', sheets: '图纸',
  model: '模型', models: '模型', box: '方盒', cylinder: '圆柱', solid: '实体',
  sketch: '草图', profile: '轮廓', outline: '轮廓', housing: '外壳', cover: '盖板',
  base: '底座', shaft: '轴', flange: '法兰', gear: '齿轮', fixture: '夹具',
  sample: '样例', test: '测试', scheme: '方案', report: '报告', quote: '报价单',
  template: '模板', product: '产品', design: '设计', mount: '安装件', core: '核心',
  total: '总成', conveyor: '输送线', isometric: '轴测图', selection: '选区',
}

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
  const cleaned = String(base || '图纸')
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')
    .replace(/^[._]+/, '')
    .slice(0, 64)
  return cleaned === '' ? '图纸' : cleaned
}

function hasChinese(value) {
  return /[\u3400-\u9fff]/.test(String(value || ''))
}

function formatLabel(format) {
  return FORMAT_LABELS[String(format || '').toLowerCase()] || '文件'
}

function sourceLabel(format) {
  return SOURCE_LABELS[String(format || '').toLowerCase()] || '图纸'
}

function viewLabel(name) {
  return VIEW_LABELS[String(name || '').toLowerCase()] || '视图'
}

function translateStem(stem) {
  const raw = String(stem || '').trim()
  if (raw === '') return ''
  if (hasChinese(raw)) return raw
  const tokens = raw.toLowerCase().split(/[-_\s.]+/).filter(Boolean)
  if (tokens.length === 0) return ''
  const mapped = []
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      mapped.push(token)
      continue
    }
    const word = STEM_WORDS[token]
    if (!word) return ''
    mapped.push(word)
  }
  return mapped.join('')
}

function defaultNameFor3d(inputPath, options) {
  const stem = path.basename(inputPath, path.extname(inputPath))
  const translated = translateStem(stem)
  if (translated !== '') return translated
  if (options.sheet === 'six' || options.views.length >= 6) return '六视图'
  if (options.sheet === 'parts') return '零件图'
  if (options.sheet === 'combined') return '装配图'
  if (options.views.length === 3 && ['front', 'top', 'right'].every((item) => options.views.includes(item))) {
    return '三视图'
  }
  if (options.views.length === 1) return viewLabel(options.views[0])
  return '工程图'
}

function defaultNameFor2d(inputPath, options) {
  const stem = path.basename(inputPath, path.extname(inputPath))
  const translated = translateStem(stem)
  if (translated !== '') return translated
  if (options.assembly) return '装配模型'
  if (options.formats.length === 1 && options.formats[0] === 'png') return '三维预览图'
  return '三维实体'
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
  return '外形尺寸：' + Math.round(x * 100) / 100 + ' × ' + Math.round(y * 100) / 100 + ' × ' + Math.round(z * 100) / 100 + ' 毫米'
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
  if (source === '') throw new Error('缺少输入文件路径：请提供工作区相对路径或可读的绝对路径')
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
    throw new Error('相对路径不能超出当前工作区：' + source + '。工作区外的文件请直接填写其绝对路径。')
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
    throw new Error('不支持的文件类型 ' + ext + '；请输入受支持的图纸或三维模型文件（' + source + '）')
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
      throw new Error('输出格式无效：' + item + '；支持矢量图纸、二维图纸、预览图、PDF 和 DWG 图纸')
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
    throw new Error('输出格式无效；支持三维模型（STEP、STL）和预览图')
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
    defaultDescription = name + ' · ' + (file.format === 'png' ? '图纸预览图' : '工程图纸')
  } else {
    defaultDescription = name + ' · ' + (file.format === 'png' ? '三维预览图' : '三维模型')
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
    return '· ' + relative + '（' + formatLabel(file.format) + '，' + formatBytes(file.bytes) + '）'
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
  return '当前环境缺少 CAD 转换所需的组件，暂时无法转换。'
    + '请在插件设置中检查 CAD 转换环境配置，或联系管理员确认相关组件已安装后重试。'
}

function optionalArgs(args) {
  const keys = [
    'sheet', 'paper', 'orientation', 'drawingScale', 'title', 'drawingNumber', 'revision',
    'date', 'projection', 'includeHidden', 'includeDimensions', 'includeBalloons', 'includeParts', 'maxParts', 'partViews',
    'dimensions', 'callouts', 'gdt', 'datums',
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
  if (!fs.existsSync(scriptPath)) return { ok: false, reason: '拆图检测组件缺失' }
  const run = await runProcess(python, [scriptPath, JSON.stringify({ path: inputPath })], {
    timeoutMs: 120000,
    maxBuffer: 16 * 1024 * 1024,
    env: childEnv(),
  })
  const stdout = String(run.stdout || '')
  const line = stdout.split(/\r?\n/).reverse().find((entry) => entry.startsWith('PLANB_VIEW_DETECT_RESULT '))
  if (!line) {
    return { ok: false, reason: '拆图检测没有返回结果' }
  }
  try {
    return JSON.parse(line.slice('PLANB_VIEW_DETECT_RESULT '.length))
  } catch {
    return { ok: false, reason: '拆图检测结果无法识别' }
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
    tips.push('输出目录无法写入：请换一个可写的工作区，或在系统隐私设置中授权后重试。')
  }
  if (/DWG|dwg/i.test(text)) tips.push('DWG 图纸需要本机具备转换能力；请先另存为 DXF 图纸后再转换。')
  if (/PDF|fitz|PyMuPDF/i.test(text)) tips.push('PDF 输入需要本机支持 PDF 图纸读取；扫描件或图片请改用图片格式输入。')
  if (/没有可用的输出文件|输出文件|FileNotFound|ENOENT/i.test(text)) {
    tips.push('转换完成但没有可用文件：请检查输出目录是否可写、磁盘空间是否充足后重试。')
  }
  if (/没有返回结果|stderr|退出码|崩溃|超时|timeout/i.test(text)) {
    tips.push('转换过程没有正常完成：请确认输入文件可以正常打开，稍后重试；仍失败请联系管理员检查转换环境。')
  }
  tips.push('整套多视图二维图纸请改用图纸还原功能重建三维模型；本工具只适合单个闭合轮廓的拉伸。')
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
    if (!fs.existsSync(runnerPath)) return { ok: false, output: '', error: '转换组件不完整，暂时无法执行转换，请重新安装插件', durationMs: Date.now() - startedAt }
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
    const name = safeName(args.name, defaultNameFor3d(input.path, { sheet, views }))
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
    if (result.timedOut) return { ok: false, output: '', error: '图纸转换超过 ' + Math.round(timeoutMs / 1000) + ' 秒，已终止。请减少视图或输出格式后重试。', durationMs: Date.now() - startedAt }
    const payload = readResultLine(result.stdout)
    if (payload === null) {
      return {
        ok: false, output: '',
        error: '图纸转换没有正常完成，可能是转换组件异常或超时。请确认输入文件能正常打开后重试；仍失败请联系管理员检查转换环境。',
        durationMs: Date.now() - startedAt,
      }
    }
    if (payload.ok !== true) {
      return { ok: false, output: '', error: payloadError(payload, '三维转二维图纸失败'), durationMs: Date.now() - startedAt }
    }
    const files = validateOutputFiles(payload, workspacePath, outDir)
    if (files.length === 0) {
      return { ok: false, output: '', error: '转换完成但没有可用的输出文件：' + payloadError(payload, '原因未知，请检查输出目录是否可写后重试'), durationMs: Date.now() - startedAt }
    }
    const meta = payload.meta && typeof payload.meta === 'object' ? payload.meta : {}
    const viewsMeta = Array.isArray(meta.views) ? meta.views : []
    const viewText = viewsMeta.map((item) => {
      const label = viewLabel(item.view)
      return label + ' 可见边 ' + Number(item.visible_edges || 0) + ' 条 / 隐藏边 ' + Number(item.hidden_edges || 0) + ' 条'
    }).join('；')
    const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((item) => typeof item === 'string' && item !== '') : []
    const pages = Number(meta.pages || 1)
    const complete = formats.filter((format) => {
      const group = files.filter((item) => item.format === format)
      return format === 'pdf' ? group.length === 1 && group[0].pages === pages
        : group.length === pages && group.every((item, index) => item.page === index + 1)
    })
    const missing = formats.filter((format) => !complete.includes(format))
    if (missing.length) warnings.push('以下输出未完整生成或未通过检查，请复核：' + missing.map((item) => formatLabel(item)).join('、'))
    const lines = [
      '「' + name + '」工程图纸' + (missing.length ? '部分生成' : '已生成') + '：'
        + (Array.from(new Set(complete.map((item) => formatLabel(item)))).join('、') || '没有完整图纸')
        + '；投影法：' + (meta.projection?.startsWith('FIRST') ? '第一角法' : '第三角法')
        + '。请复核尺寸与公差。',
      ...filesLines(workspacePath, files),
      '',
      '来源：' + sourceLabel(meta.source_format) + ' · 单位：毫米 · 输出比例 ' + scale
        + (meta.drawing_scale ? ' · 图纸比例 ' + meta.drawing_scale : ''),
    ]
    if (Number.isFinite(Number(meta.precision_mm))) {
      lines.push('曲线细化精度：最大弦高偏差 ' + Number(meta.precision_mm) + ' 毫米')
    }
    if (meta.hole_count) {
      lines.push('孔系：图纸标注 ' + meta.hole_groups_drawn + ' 组，共记录 ' + meta.hole_count + ' 处轴向孔。盲孔深度从开口端面量至平底，螺纹和相贯处须复核。')
    }
    if (meta.paper) {
      lines.push('图幅：' + meta.paper + ' ' + (ORIENTATION_LABELS[meta.orientation] || '横向')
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
    lines.push('', '核对图框、标题栏、视图标签及孔位表。尺寸与公差需经工程审签。')
    if (complete.includes('pdf')) lines.push(meta.pdf_mode === 'vector' ? 'PDF 为矢量图纸。' : '请复核 PDF 清晰度与打印比例。')
    const deliverables = files.map((file) => buildDeliverable(file, name, summary, TOOL_3D_TO_2D))
    const deliverable = deliverables[files.indexOf(pickDeliverable(files, TOOL_3D_TO_2D))]
    logger.info('CAD 三维转二维完成', { name, formats, views, sheet, inputMode: input.mode, workspace: workspacePath })
    return { ok: complete.length > 0, output: lines.join('\n'), durationMs: Date.now() - startedAt, deliverable, deliverables,
      error: complete.length ? undefined : '没有完整通过检查的出图格式。',
      payload: { status: missing.length ? 'partial' : 'ready', meta, files, warnings, missing } }
  } catch (error) {
    return { ok: false, output: '', error: '三维转二维图纸失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - startedAt }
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
    if (!fs.existsSync(runnerPath)) return { ok: false, output: '', error: '转换组件不完整，暂时无法执行转换，请重新安装插件', durationMs: Date.now() - startedAt }
    const input = resolveInput(args.path, workspacePath, INPUT_2D_EXTENSIONS)
    let thickness = Number(args.thickness)
    if (!Number.isFinite(thickness) || thickness <= 0) thickness = 3
    thickness = Math.min(10000, Math.max(0.01, thickness))
    const formats = normalizeFormats2d(args.formats, args.format)
    const name = safeName(args.name, defaultNameFor2d(input.path, { formats, assembly: args.assembly === true }))
    const summary = typeof args.summary === 'string' && args.summary.trim() !== '' ? args.summary.trim() : ''
    const outDir = resolveOutputDir(workspacePath, config)
    const timeoutMs = clampTimeout(config, args) * 1000
    const python = resolvePython(config, logger)
    if (python === null) return { ok: false, output: '', error: missingPythonError(), durationMs: Date.now() - startedAt }
    // 写盘预检：输出目录不可写时直接给出可执行建议，而不是让 runner 在深路径里抛 EPERM。
    try {
      fs.accessSync(outDir, fs.constants.W_OK)
    } catch {
      return {
        ok: false, output: '',
        error: '输出目录不可写：' + outDir
          + '\n下一步：换一个可写工作区，或在系统「隐私与安全性」中允许 iuniva 访问该目录后重试。',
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
              error: '选择视图的方式无效：' + String(selection.raw) + '。请说明使用第几个视图、自动选择主视图或转换整张图纸。\n检测到的视图：'
                + describeDetectedViews(detection) + '\n下一步：整套多视图图纸请改用图纸还原功能；只取一个视图时可指定视图序号或框选区域。',
            }
          }
          if (selection.mode === 'all') {
            effectiveRegion = null
            guardNotes.push('已按你的要求整图拉伸：图纸含 ' + detection.viewCount + ' 个视图' + (hasFrame ? '与图框/标题栏' : '') + '，结果可能不适用于零件级三维模型。')
          } else if (effectiveRegion !== null) {
            guardNotes.push('已按指定区域裁切：图纸含 ' + detection.viewCount + ' 个视图' + (hasFrame ? '与图框/标题栏' : '') + '，只转换选区。')
          } else if (input.ext === '.pdf') {
            return {
              ok: false, output: '', durationMs: Date.now() - startedAt,
              error: '检测到整页图纸（' + detection.viewCount + ' 个视图' + (hasFrame ? '，含图框/标题栏' : '') + '），无法直接整页拉伸。\n检测到的视图：'
                + describeDetectedViews(detection)
                + '\n下一步：① 整套多视图图纸请改用图纸还原功能重建三维模型；'
                + '② 只取某个视图时请框选该视图范围（按图纸坐标）；③ 确认要转换整页轮廓时请明确选择整张图纸。',
            }
          } else {
            const views = Array.isArray(detection.views) ? detection.views : []
            const selected = selection.mode === 'index'
              ? views.find((view) => view.index === selection.index)
              : views.find((view) => view.index === detection.recommendedView) || views[0]
            if (!selected) {
              return {
                ok: false, output: '', durationMs: Date.now() - startedAt,
                error: '指定的第 ' + String(args.view) + ' 个视图不存在（共检测到 ' + views.length + ' 个视图）。\n检测到的视图：'
                  + describeDetectedViews(detection) + '\n整套多视图图纸请改用图纸还原功能重建三维模型。',
              }
            }
            effectiveRegion = selected.bbox
            guardNotes.push(
              '检测到整页图纸（' + detection.viewCount + ' 个视图' + (hasFrame ? '，含图框/标题栏' : '') + '）：默认只拉伸'
              + (selected.roleHint === 'front' ? '推荐主视图' : '最大视图') + '（第 ' + selected.index + ' 个，'
              + selected.widthMm + ' × ' + selected.heightMm + ' 毫米）；整页拉伸会混入图框/其它视图，已自动裁切。'
              + '整套图纸还原三维模型请优先使用图纸还原功能；要整页轮廓请明确选择整张图纸。'
            )
          }
        } else {
          guardNotes.push('拆图检测：只有 1 个视图且无图框，按单轮廓拉伸处理。')
        }
      } else {
        guardNotes.push('拆图检测暂不可用（' + String(detection.reason || '原因未知') + '）：按整张图纸处理；整套图纸建议改用图纸还原功能。')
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
        error: '图纸转换超过 ' + Math.round(timeoutMs / 1000) + ' 秒被终止。\n'
          + conversionSuggestion('timeout').map((tip) => '· ' + tip).join('\n'),
        durationMs: Date.now() - startedAt,
      }
    }
    const payload = readResultLine(result.stdout)
    if (payload === null) {
      const errorText = '图纸转换没有正常完成，可能是转换组件异常或超时。'
        + '\n下一步：\n' + conversionSuggestion('timeout').map((tip) => '· ' + tip).join('\n')
      return { ok: false, output: '', error: errorText, durationMs: Date.now() - startedAt }
    }
    if (payload.ok !== true) {
      const message = payloadError(payload, '二维转三维转换失败')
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
        error: '转换完成但没有可用的输出文件（准备了 ' + reported + ' 个文件，检查后没有有效结果：可能未真正写入、为空或超出大小限制）。\n'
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
      '已根据「' + name + '」的二维轮廓生成三维实体（厚度 ' + thickness + ' 毫米）',
      ...filesLines(workspacePath, files),
      '',
      '来源：' + sourceLabel(meta.source_format) + ' · 单位：毫米',
    ]
    if (Number.isFinite(Number(meta.precision_mm))) {
      lines.push('轮廓细化精度：最大偏差 ' + Number(meta.precision_mm) + ' 毫米')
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
      const stacked = String(assembly.clearanceMode || 'stack') === 'stack'
      lines.push('装配：' + Number(assembly.instances || 0) + ' 个零件实例 / ' + Number(assembly.groups || 0) + ' 组，'
        + (stacked ? '按层叠方式预留 ' + Number(assembly.clearanceMm || 0) + ' 毫米间隙' : '保持在同一平面，未预留间隙'))
      lines.push('平面重叠：' + Number(assembly.planarOverlaps || 0) + ' 对' + (Number(assembly.planarOverlaps || 0) > 0 ? '，请复核零件排布。' : '。'))
    }
    const filterParts = []
    if (Array.isArray(meta.region) && meta.region.length === 4) {
      filterParts.push('范围 ' + meta.region.map((value) => Math.round(Number(value) * 100) / 100).join(' × '))
    }
    if (Array.isArray(meta.layers) && meta.layers.length > 0) filterParts.push('图层 ' + meta.layers.join('、'))
    if (Array.isArray(meta.blocks) && meta.blocks.length > 0) filterParts.push('块参照 ' + meta.blocks.join('、'))
    if (filterParts.length > 0) lines.push('选区：' + filterParts.join('；'))
    if (Array.isArray(meta.drawing_bbox) && meta.drawing_bbox.length === 4) {
      lines.push('图纸范围：' + meta.drawing_bbox.map((value) => Math.round(Number(value) * 100) / 100).join(' × ') + ' 毫米')
    }
    if (typeof meta.unit_note === 'string' && meta.unit_note !== '') lines.push(meta.unit_note)
    if (warnings.length > 0) lines.push('', '提示：', ...warnings.map((item) => '· ' + item))
    if (input.mode === 'absolute') lines.push('', '输入使用绝对路径（只读），输出已写入当前会话工作区。')
    const hasSelectionPreview = files.some((file) => /-(选区)\.png$/.test(file.path))
    lines.push('', files.some((file) => file.format === 'png')
      ? (hasSelectionPreview
        ? '已生成三维预览图与二维选区图；三维模型文件可用于后续设计、加工。'
        : '已生成三维预览图；三维模型文件可用于后续设计、加工。')
      : '三维模型文件已写入工作区，可在右侧预览或导入三维软件查看。')
    const deliverables = files.map((file) => buildDeliverable(file, name, summary, TOOL_2D_TO_3D))
    const deliverable = deliverables[files.indexOf(pickDeliverable(files, TOOL_2D_TO_3D))]
    logger.info('CAD 二维转三维完成', { name, thickness, closed, open, formats, inputMode: input.mode, workspace: workspacePath })
    return { ok: true, output: lines.join('\n'), durationMs: Date.now() - startedAt, deliverable, deliverables,
      payload: { meta, files, warnings } }
  } catch (error) {
    return { ok: false, output: '', error: '二维转三维转换失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - startedAt }
  }
}

const REFERENCE = [
  'CAD 图纸转换速查',
  '',
  '可用能力：',
  '1) 三维转二维工程图：输入常见三维模型（STEP、IGES、STL 等），输出带图框、分区、标题栏、视图标签和技术要求的工程图纸，支持矢量图、图纸交换格式、图片、PDF 与 DWG。',
  '   - 默认输出主视图、俯视图、右视图三视图；可改为六视图、多零件分图、总装分图或自定义视图组合。',
  '   - 图幅支持自动、A4 至 A0，可指定横向/纵向与绘图比例；比例放不下时会自动调整并提示。',
  '   - 可按第一角法或第三角法出图；可显示隐藏线、尺寸标注、引线、形位公差与基准。',
  '   - 支持工序指导书版式（右侧工序栏、物料表、底部标题带）；不选模板时使用标准标题栏。',
  '   - 未指定输出名称时默认使用中文名（如三视图、六视图、零件图、装配图）；请优先提供中文名称，例如「支架总装图」。',
  '   - 未指定标题时默认使用输出名称，图号自动生成，版本默认 A，日期默认当天。',
  '2) 二维转三维模型：输入二维图纸、矢量图或清晰图片，识别闭合轮廓并拉伸为三维实体，可同时生成预览图。',
  '   - 拉伸厚度默认 3 毫米，可自行指定；轮廓按包含关系识别外轮廓与孔。',
  '   - 输入支持 DXF、DWG、PDF、矢量图以及 PNG、JPG、BMP、TIFF、WebP 图片；PDF 可选页码和图纸比例。',
  '   - 多视图整页图纸默认自动裁到推荐主视图；也可按视图序号选择、按图纸范围框选、按图层或块参照筛选。',
  '   - 可生成选区预览图与装配模型；装配可按块或图层分组并预留间隙。',
  '   - 没有闭合轮廓、轮廓自交或尺寸异常时会给出明确原因和下一步。',
  '   - 未指定输出名称时默认使用中文名（如三维模型、装配模型、三维预览图）；请优先提供中文名称。',
  '',
  '输入路径：',
  '- 可使用工作区相对路径，也可使用工作区外的只读绝对路径（例如上传附件）；单个文件不超过 200MB。',
  '- 三维模型支持 .step / .stp / .iges / .igs / .stl；二维图纸和图片支持 .dxf / .dwg / .pdf / .svg / .png / .jpg / .jpeg / .bmp / .tif / .tiff / .webp。',
  '- 输出只写入当前会话工作区的「cad-convert」目录，不会复制或修改输入文件。',
  '',
  '推荐流程：',
  '1) 三维模型出图：优先同时选择 PDF 与矢量图，必要时再加二维图纸与图片；',
  '2) 多零件总装：选择总装分图模式，一次得到总体三视图、六视图和每个零件的分图；',
  '3) 单轮廓图纸转三维：指定拉伸厚度并生成三维模型与预览图；',
  '4) 整套多视图图纸还原三维模型时，请改用图纸还原功能。',
  '',
  '限制与注意：',
  '- 精度默认按 0.01 毫米控制曲线偏差，可按需调细，但采样点会增多；隐藏线为 0 时可能是该视角下与可见线重合。',
  '- DWG 输入输出依赖本机转换能力，复杂图纸可能出现兼容性差异；需要严格兼容时建议提供或改用 DXF 与 PDF。',
  '- PDF 与图片输入需要轮廓闭合、对比清晰；扫描件或带阴影的照片可能识别不准。',
  '- 二维转三维只做单层拉伸，不支持多厚度、抽壳和倒角；假定轮廓闭合且不自交。',
  '- 尺寸与公差需由设计方给定，最终图纸须经工程审签。',
].join('\n')

function toolDefinitions() {
  return {
    threeD: {
      name: TOOL_3D_TO_2D,
      description: '把三维模型（STEP / IGES / STL 等）转成正式二维工程图纸：自动生成图框、分区、标题栏、视图标签与技术要求，可见线与隐藏线分离，曲线按精度容差细化。可输出矢量图、二维图纸、预览图、PDF 与 DWG；图纸版式支持三视图、六视图、多零件分图、总装分图与自定义视图。默认输出名称和标题使用中文（如三视图、六视图、零件图、装配图），请优先用中文名命名；输入支持工作区相对路径或工作区外只读绝对路径，结果写入当前会话工作区的 cad-convert 目录。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输入文件路径：工作区相对路径或工作区外只读绝对路径；支持 .step / .stp / .iges / .igs / .stl。' },
          views: { type: 'array', items: { type: 'string', enum: ['front', 'top', 'right', 'left', 'back', 'bottom', 'iso'] }, description: '要投影的视图，默认主视图、俯视图、右视图。' },
          format: { type: 'string', enum: ['svg', 'dxf', 'png', 'pdf', 'dwg'], description: '单个输出格式，默认矢量图；需要多种结果时请使用 formats。' },
          formats: { type: 'array', items: { type: 'string', enum: ['svg', 'dxf', 'png', 'pdf', 'dwg'] }, description: '多个输出格式，可同时生成图纸、预览图和 PDF 等。' },
          sheet: { type: 'string', enum: ['views', 'combined', 'six', 'parts', 'auto'], description: '图纸版式：按视图出图（默认）、总装分图（总体三视图 + 六视图 + 多实体时每零件分图）、六视图、零件分图或自动。' },
          paper: { type: 'string', enum: ['auto', 'A4', 'A3', 'A2', 'A1', 'A0'], description: '图幅，默认自动（优先 A4，放不下用 A3）。' },
          orientation: { type: 'string', enum: ['landscape', 'portrait'], description: '图幅方向，默认横向。' },
          scale: { type: 'number', description: '输出缩放倍数 0.05–20，默认 1；标题栏会显示实际图纸比例。' },
          precisionMm: { type: 'number', description: '曲线细化最大偏差（毫米），默认 0.01，范围 0.0005–2；越小越贴近真实形状，采样点也越多。' },
          drawingScale: { type: 'string', description: '指定图纸比例，如 "1:2" 或 "2:1"；放不下时会自动调整并提示。' },
          title: { type: 'string', description: '标题栏中的图纸标题，默认使用输出名称。' },
          drawingNumber: { type: 'string', description: '标题栏中的图号，默认自动生成。' },
          revision: { type: 'string', description: '版本号，默认 A。' },
          date: { type: 'string', description: '标题栏日期，默认当天（YYYY-MM-DD）。' },
          projection: { type: 'string', enum: ['third', 'first'], description: '实际投影布局。first 为第一角法，third 为第三角法（默认）。' },
          includeDimensions: { type: 'boolean', description: '绘制总尺寸和指定的尺寸、公差与引线，默认开启。' },
          includeBalloons: { type: 'boolean', description: '在装配视图中显示序号气泡。' },
          dimensions: { type: 'array', items: { type: 'object', required: ['view', 'type', 'from', 'to'],
            properties: { view: { type: 'string' }, type: { type: 'string', enum: ['horizontal', 'vertical'] },
              from: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
              to: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
              text: { type: 'string' }, offset: { type: 'number' }, part: { type: 'string' } } },
            description: '视图投影平面的毫米坐标，U 向右、V 向上。省略 text 时按端点自动测量。' },
          callouts: { type: 'array', items: { type: 'object' }, description: '引线条目包含 view、at、text，可选 to 和 part。坐标为投影平面 [u,v] mm。' },
          gdt: { type: 'array', items: { type: 'object' }, description: '几何公差条目包含 view、at、frame。frame 包含 type、value 及可选 datums，由设计方提供。' },
          datums: { type: 'array', items: { type: 'object' }, description: '基准条目包含 view、at 和 label，可选 part。' },
          includeHidden: { type: 'boolean', description: '是否绘制隐藏线，默认开启。' },
          includeParts: { type: 'boolean', description: '总装分图时是否输出每个零件的分图，多实体时默认开启。' },
          maxParts: { type: 'number', description: '最多输出多少张零件分图，默认 16。' },
          partViews: { type: 'array', items: { type: 'string', enum: ['front', 'top', 'right', 'left', 'back', 'bottom', 'iso'] }, description: '零件分图使用的视图，默认主视图、俯视图、右视图、轴测图。' },
          template: { type: 'string', enum: ['default', 'process'], description: '图纸模板：默认使用标准标题栏；工序指导书版式带右侧工序栏、物料表与底部标题带。' },
          company: { type: 'string', description: '标题栏中的单位名称，默认 iuniva。' },
          material: { type: 'string', description: '标题栏与物料表中的材料。' },
          processFlow: { type: 'array', items: { type: 'string' }, description: '右侧工序栏的工序步骤，例如"来料检验 (000)"、"冲压 (010)"、"包装 (020)"。' },
          preparedBy: { type: 'string', description: '工序指导书中的编制人。' },
          verifiedBy: { type: 'string', description: '工序指导书中的审核人。' },
          approvedBy: { type: 'string', description: '工序指导书中的批准人。' },
          subtitle: { type: 'string', description: '标题下方的副标题（可选）。' },
          weight: { type: 'string', description: '标题栏中的零件重量。' },
          designer: { type: 'string', description: '标题栏中的设计人。' },
          checker: { type: 'string', description: '标题栏中的校对人。' },
          approver: { type: 'string', description: '标题栏中的批准人。' },
          process: { type: 'string', description: '标题栏中的工艺名称。' },
          standardizer: { type: 'string', description: '标题栏中的标准化人。' },
          stage: { type: 'string', description: '标题栏中的阶段标记。' },
          name: { type: 'string', description: '输出文件名（不含扩展名）。请使用中文主文件名，例如"支架总装图"；未提供时自动使用中文默认名（三视图、六视图、零件图、装配图等）。' },
          summary: { type: 'string', description: '交付物卡片上的一句话说明（可选）。' },
          timeoutSeconds: { type: 'number', description: '单次转换超时时间（秒，10–600）。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    twoD: {
      name: TOOL_2D_TO_3D,
      description: '把二维图纸、矢量图或图片中的闭合轮廓拉伸为三维实体。支持 DXF、DWG、PDF、矢量图与 PNG/JPG/BMP/TIFF/WebP 图片；闭合轮廓按包含关系识别为外轮廓与孔，嵌套在孔中的轮廓会单独成体，开放线段首尾相连可组成闭合轮廓。可输出三维模型与预览图，默认输出名称使用中文（如三维实体、装配模型、三维预览图），请优先用中文名命名。多视图整页图纸默认自动裁到推荐主视图；总装图可用图纸范围、图层或块参照筛选；单个文件不超过 200MB，结果写入当前会话工作区的 cad-convert 目录。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输入二维图纸或图片路径：工作区相对路径或工作区外只读绝对路径；支持 .dxf / .dwg / .pdf / .svg / .png / .jpg / .jpeg / .bmp / .tif / .tiff / .webp。多视图整页图纸默认自动裁到推荐主视图，多视图 PDF 需要先选择视图或框选范围。' },
          view: { type: ['number', 'string'], description: '多视图图纸的视图选择：第几个视图、自动选择主视图（默认）或整张图纸；整图拉伸可能混入图框与其他视图。' },
          thickness: { type: 'number', description: '拉伸厚度（毫米），默认 3。' },
          formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'png'] }, description: '输出格式，默认三维模型与预览图。' },
          page: { type: 'number', description: 'PDF 页码，默认第 1 页。' },
          dpi: { type: 'number', description: '图片或 PDF 转图片时的分辨率，默认按图片信息或 96，PDF 回退默认 300。' },
          pixelSize: { type: 'number', description: '图片每像素对应的毫米数，填写后优先于 dpi。' },
          precisionMm: { type: 'number', description: '二维轮廓简化与曲线细化的最大偏差（毫米），矢量默认 0.005，图片默认 0.05，范围 0.0005–2；越小越精确，顶点也越多。' },
          pdfScale: { type: 'number', description: 'PDF 图纸比例换算系数，默认 1（按 1 点 = 0.3528 毫米读取）；1:2 图纸请填 2，按实际尺寸生成模型。' },
          rasterMode: { type: 'string', enum: ['auto', 'lineart', 'silhouette'], description: '图片提取方式：自动、线稿封闭区域或轮廓剪影。' },
          threshold: { type: 'number', description: '图片前景识别阈值 0–255，默认自动选取。' },
          pdfMode: { type: 'string', enum: ['auto', 'vector', 'raster'], description: 'PDF 提取方式：自动优先矢量，无法提取时再按图片处理。' },
          unitScale: { type: 'number', description: '几何尺寸的额外换算系数，例如缺少单位信息的英寸图纸填 25.4；一般无需填写。' },
          region: {
            type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4,
            description: '图纸坐标系中的范围框 [x0, y0, x1, y1]；只转换中心点落在范围框内的闭合轮廓，适合从总装图中只取一个视图或零件。',
          },
          layers: {
            type: 'array', items: { type: 'string' },
            description: '只转换指定图层上的图形；块内位于 0 图层的内容会一并保留。',
          },
          blocks: {
            type: 'array', items: { type: 'string' },
            description: '只转换指定块参照及其内部图形，忽略散落的模型空间图形。',
          },
          preview: { type: 'boolean', description: '同时输出选区预览图，显示选中的二维轮廓与范围框。' },
          allowLarge: { type: 'boolean', description: '跳过整图过大保护，默认关闭；整张总装图直接拉伸通常得不到可用模型。' },
          maxEntities: { type: 'number', description: '未指定范围、图层或块筛选时的整图图元数量上限，默认 20000。' },
          maxContours: { type: 'number', description: '筛选后允许的闭合轮廓数量上限，默认 3000。' },
          gapToleranceMm: { type: 'number', description: '开放线段端点自动吸附容差（毫米），默认按选区大小自适应，最多 1 毫米。' },
          maxChains: { type: 'number', description: '参与拼接的开放线段数量上限，默认 6000；选区很大且速度慢时调低。' },
          assembly: { type: 'boolean', description: '按块实例生成装配模型而不是合并为一个实体；每件单独拉伸，可按块或图层分组。' },
          clearanceMm: { type: 'number', description: '装配间隙（毫米），默认 0.5；层叠排布时每件按该间隙逐层错开。' },
          clearanceMode: { type: 'string', enum: ['stack', 'none'], description: '层叠排布（默认，按高度错开保证间隙）或保持在同一平面并报告平面重叠。' },
          groupBy: { type: 'string', enum: ['block', 'layer'], description: '装配分组方式：按块或按图层，默认按块。' },
          maxInstances: { type: 'number', description: '装配最多包含的块实例数量，默认 100。' },
          name: { type: 'string', description: '输出文件名（不含扩展名）。请使用中文主文件名，例如"支架三维模型"；未提供时自动使用中文默认名（三维实体、装配模型、三维预览图等）。' },
          summary: { type: 'string', description: '交付物卡片上的一句话说明（可选）。' },
          timeoutSeconds: { type: 'number', description: '单次转换超时时间（秒，10–600）。' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    reference: {
      name: TOOL_REFERENCE,
      description: '返回 CAD 图纸转换的简要使用说明：支持的文件类型、图纸版式、视图、输入路径规则、中文交付文件名约定与已知限制。复杂转换前可先调用。',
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
