/**
 * Bob 接入：外部进程调用面向 AI 代理的 3D 建模与路径追踪引擎。
 *
 * 定位：示意 / 探索级建模与渲染，不进制造交付链。
 * - 插件内置多平台 Bob（MIT）；解析顺序：插件配置 → 环境变量 → 内置 → PATH（含 ~/.local/bin）。
 * - 脚本写进会话工作区 bob/<name>/，按米、Z 向上、度；超时与输出上限都做约束，
 *   失败原样回传上游的行列错误，不伪造成功。
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOL_MODEL = 'bob_model'
const TOOL_SPEC = 'bob_spec'
const TOOL_INSPECT = 'bob_inspect'
const FORMAT_EXT = { glb: '.glb', stl: '.stl', obj: '.obj', png: '.png', gif: '.gif' }
const FORMAT_LABELS = { glb: '三维模型', stl: '三维网格', obj: '三维网格', png: '渲染图', gif: '渲染图' }
const RENDER_FORMATS = new Set(['png', 'gif'])
const SPEC_TOPICS = new Set(['materials', 'scene', 'anim', 'sculta', 'cli', 'all'])
const DEFAULT_FORMATS = ['glb', 'stl', 'png']
const MAX_SCRIPT = 200000
const MAX_OUTPUT = 200000
const MAX_STDERR = 16000
const MAX_WARNINGS = 12
const BUNDLED_BOB_ROOT = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'native', 'bob')

function loggerOf(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

/** 兼容用户自装 Bob（含 Docker / WSL 垫片）的常见目录；桌面启动时 PATH 很短，需要补齐。 */
function searchPath() {
  const home = process.env.HOME || process.env.USERPROFILE || ''
  const extra = [
    home ? path.join(home, '.local', 'bin') : '',
    home ? path.join(home, '.docker', 'bin') : '',
    home ? path.join(home, '.orbstack', 'bin') : '',
    '/usr/local/bin',
    '/opt/homebrew/bin',
    '/Applications/Docker.app/Contents/Resources/bin',
    '/usr/bin',
    '/bin',
    '/usr/sbin',
    '/sbin',
  ].filter(Boolean)
  const current = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  return [...new Set([...current, ...extra])].join(path.delimiter)
}

function childEnv() {
  const env = {
    PATH: searchPath(),
    HOME: process.env.HOME || process.env.USERPROFILE || '',
    LANG: process.env.LANG || 'en_US.UTF-8',
    NO_COLOR: '1',
  }
  for (const key of ['TMPDIR', 'TEMP', 'TMP']) {
    if (process.env[key]) env[key] = process.env[key]
  }
  if (process.platform === 'win32') {
    for (const key of ['SystemRoot', 'ComSpec', 'PATHEXT', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA']) {
      if (process.env[key]) env[key] = process.env[key]
    }
  }
  return env
}

function isExecutable(file) {
  try {
    const stat = fs.statSync(file)
    if (!stat.isFile()) return false
    return process.platform === 'win32' || (stat.mode & 0o111) !== 0
  } catch {
    return false
  }
}

function bundledBinaryCandidates() {
  if (!['darwin', 'win32', 'linux'].includes(process.platform) || !['arm64', 'x64'].includes(process.arch)) return []
  const dir = path.join(BUNDLED_BOB_ROOT, process.platform + '-' + process.arch)
  const suffix = process.platform === 'win32' ? '.exe' : ''
  return [path.join(dir, 'bob' + suffix), path.join(dir, 'bob-noavx' + suffix)]
}

let bundledBinaryCache = null

/** 首次使用时按顺序选内置二进制；先试主版本，旧 CPU 不支持 AVX2 时再试 noavx。 */
function findBundledBinary() {
  if (bundledBinaryCache !== null) return bundledBinaryCache
  for (const candidate of bundledBinaryCandidates()) {
    try {
      const stat = fs.statSync(candidate)
      if (!stat.isFile()) continue
      if (process.platform !== 'win32' && (stat.mode & 0o111) === 0) fs.chmodSync(candidate, 0o755)
      const version = spawnSync(candidate, ['version'], { encoding: 'utf8', timeout: 3000, windowsHide: true, env: childEnv() })
      if (version.status === 0) {
        bundledBinaryCache = candidate
        return candidate
      }
    } catch {}
  }
  bundledBinaryCache = ''
  return ''
}

function expandHome(value) {
  const home = process.env.HOME || process.env.USERPROFILE || ''
  return home ? value.replace(/^~(?=$|[\\/])/, home) : value
}

function findOnPath(command, env) {
  const names = process.platform === 'win32'
    ? [command + '.exe', command + '.cmd', command + '.bat', command]
    : [command]
  for (const dir of String(env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const name of names) {
      const candidate = path.join(dir, name)
      if (isExecutable(candidate)) return candidate
    }
  }
  return ''
}

function resolveBinary(config) {
  const configured = config && typeof config.bobPath === 'string' ? expandHome(config.bobPath.trim()) : ''
  if (configured && isExecutable(configured)) return { command: configured, prefix: [], source: 'config' }
  const fromEnv = expandHome(String(process.env.PLANB_BOB_BIN || '').trim())
  if (fromEnv && isExecutable(fromEnv)) return { command: fromEnv, prefix: [], source: 'env' }
  const bundled = findBundledBinary()
  if (bundled) return { command: bundled, prefix: [], source: 'bundled' }
  const found = findOnPath('bob', childEnv())
  if (found) return { command: found, prefix: [], source: 'path' }
  return null
}

function missingBinaryError() {
  return '未找到可用的 Bob 程序。当前平台的内置二进制缺失或无法运行，请重新安装插件；'
    + '也可以自行安装 Bob（https://github.com/bndrwe/bob）后在「设置 → 插件 → Bob 建模与渲染」里填写可执行文件路径，'
    + '或设置环境变量 PLANB_BOB_BIN。'
}

function runBob(binary, args, cwd, timeoutSec) {
  return new Promise((resolve) => {
    const started = Date.now()
    let stdout = ''
    let stderr = ''
    let settled = false
    let child = null
    const isBatch = process.platform === 'win32' && /\.(cmd|bat)$/i.test(binary.command)
    const command = isBatch ? '"' + binary.command + '"' : binary.command
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => {
      try { if (child) child.kill('SIGKILL') } catch {}
      finish({ ok: false, timedOut: true, code: null, stdout, stderr, durationMs: Date.now() - started })
    }, Math.max(5, Number(timeoutSec) || 180) * 1000)
    try {
      child = spawn(command, [...binary.prefix, ...args], {
        env: childEnv(),
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        shell: isBatch,
      })
    } catch (error) {
      finish({ ok: false, timedOut: false, code: null, stdout, stderr: String(error && error.message ? error.message : error), durationMs: Date.now() - started })
      return
    }
    child.stdout.on('data', (chunk) => { if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8') })
    child.stderr.on('data', (chunk) => { if (stderr.length < MAX_STDERR) stderr += chunk.toString('utf8') })
    child.on('error', (error) => {
      finish({ ok: false, timedOut: false, code: null, stdout, stderr: stderr + '\n' + String(error && error.message ? error.message : error), durationMs: Date.now() - started })
    })
    child.on('close', (code) => {
      finish({ ok: code === 0, timedOut: false, code, stdout, stderr, durationMs: Date.now() - started })
    })
  })
}

function parseJsonOutput(text) {
  const raw = String(text || '').trim()
  if (!raw) return null
  const lines = raw.split('\n').map((item) => item.trim()).filter(Boolean)
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    try { return JSON.parse(lines[index]) } catch {}
  }
  try { return JSON.parse(raw) } catch { return null }
}

function safeName(value, fallback) {
  const cleaned = String(value || '').trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (cleaned || fallback).slice(0, 60)
}

function deliverable(file, label) {
  try {
    const stat = fs.statSync(file)
    const ext = path.extname(file).toLowerCase()
    return {
      id: 'bob-' + Math.random().toString(36).slice(2, 10),
      name: path.basename(file),
      path: file,
      kind: ext === '.png' || ext === '.gif' ? 'image' : 'drawing',
      size: stat.size,
      createdAt: Date.now(),
      description: label,
    }
  } catch {
    return null
  }
}

function tail(text, limit) {
  const value = String(text || '').trim()
  return value.length > limit ? value.slice(-limit) : value
}

function shortNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 100000 || abs < 0.0001) return value.toExponential(3)
  return String(Number(value.toPrecision(4)))
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return '未知大小'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function describePart(name, info) {
  if (!info || typeof info !== 'object') return '- ' + name
  const parts = [info.watertight === true ? '封闭实体' : '未封闭']
  if (typeof info.components === 'number' && info.components > 1) parts.push(info.components + ' 个分离体')
  if (typeof info.genus === 'number' && info.genus > 0) parts.push(info.genus + ' 个通孔')
  if (info.watertight === false) {
    if (typeof info.boundary_edges === 'number') parts.push('开放边 ' + info.boundary_edges)
    if (typeof info.non_manifold_edges === 'number') parts.push('非流形边 ' + info.non_manifold_edges)
  }
  if (typeof info.volume === 'number' && Number.isFinite(info.volume)) parts.push('体积 ' + shortNumber(info.volume) + ' m³')
  if (Array.isArray(info.bbox_min) && Array.isArray(info.bbox_max) && info.bbox_min.length === 3 && info.bbox_max.length === 3) {
    const dims = [0, 1, 2].map((index) => Number(info.bbox_max[index]) - Number(info.bbox_min[index]))
    if (dims.every(Number.isFinite)) parts.push('外形 ' + dims.map(shortNumber).join(' × ') + ' m')
  }
  if (typeof info.material === 'string' && info.material && info.material !== 'default') parts.push('材质 ' + info.material)
  return '- ' + name + '：' + parts.join('，')
}

async function executeModel(args, ctx, config) {
  const started = Date.now()
  const script = typeof args.script === 'string' ? args.script : ''
  if (!script.trim()) {
    return { ok: false, error: '缺少建模内容：请先查看语法参考，再提供要生成的模型描述或建模脚本。', durationMs: 0 }
  }
  if (script.length > MAX_SCRIPT) {
    return { ok: false, error: '建模内容过长，请精简后重试。', durationMs: 0 }
  }
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法保存模型文件。', durationMs: 0 }
  const requested = Array.isArray(args.formats) && args.formats.length ? args.formats : DEFAULT_FORMATS
  const formats = []
  for (const item of requested) {
    const format = String(item || '').trim().toLowerCase()
    if (!Object.prototype.hasOwnProperty.call(FORMAT_EXT, format)) {
      return { ok: false, error: '不支持的导出格式：' + String(item) + '。Bob 支持 glb、stl、obj、png、gif。', durationMs: 0 }
    }
    if (!formats.includes(format)) formats.push(format)
  }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: Date.now() - started }
  const name = safeName(args.name, '示意模型')
  const outDir = path.join(workspace, 'bob', name)
  await fsp.mkdir(outDir, { recursive: true })
  for (const ext of new Set(Object.values(FORMAT_EXT))) {
    await fsp.rm(path.join(outDir, '模型' + ext), { force: true })
  }
  const scriptPath = path.join(outDir, '模型.pipe')
  await fsp.writeFile(scriptPath, script.endsWith('\n') ? script : script + '\n', 'utf8')

  const cliArgs = ['eval', '--json']
  if (args.preview === true) cliArgs.push('--preview')
  if (args.scene === true) cliArgs.push('--scene')
  for (const format of formats) {
    cliArgs.push(RENDER_FORMATS.has(format) ? '--render' : '--out', '模型' + FORMAT_EXT[format])
  }
  cliArgs.push('模型.pipe')
  const timeoutSec = Number(config && config.timeoutSec) || 180
  const result = await runBob(binary, cliArgs, outDir, timeoutSec)
  if (result.timedOut) {
    return {
      ok: false,
      error: '生成超时（已超过 ' + timeoutSec + ' 秒）。可调大插件设置里的单次执行超时，或先去掉渲染图只导出模型。',
      durationMs: Date.now() - started,
    }
  }
  const parsed = parseJsonOutput(result.stdout)
  if (!parsed) {
    const detail = tail(result.stderr || result.stdout, 1200) || '未知错误'
    return { ok: false, error: '建模未完成：' + detail, durationMs: Date.now() - started, payload: { binary: binary.source } }
  }
  if (parsed.ok !== true) {
    return {
      ok: false,
      error: '建模未完成：' + String(parsed.error || '未知错误'),
      durationMs: Date.now() - started,
      payload: { binary: binary.source },
    }
  }
  const produced = []
  for (const format of formats) {
    const file = path.join(outDir, '模型' + FORMAT_EXT[format])
    try {
      const stat = fs.statSync(file)
      if (stat.size > 0) produced.push({ format, file, bytes: stat.size })
    } catch {}
  }
  const deliverables = produced.map((item) => deliverable(item.file, 'Bob 示意模型（' + (FORMAT_LABELS[item.format] || '模型文件') + '）')).filter(Boolean)
  const partsEntries = parsed.parts && typeof parsed.parts === 'object' ? Object.entries(parsed.parts) : []
  const partLines = partsEntries.slice(0, 10).map(([partName, info]) => describePart(partName, info))
  if (partsEntries.length > 10) partLines.push('- 其余 ' + (partsEntries.length - 10) + ' 个零件未列出')
  const warnings = Array.isArray(parsed.warnings) ? parsed.warnings.map(String) : []
  for (const [partName, info] of partsEntries) {
    if (info && info.watertight === false) warnings.push('零件「' + partName + '」未封闭，请修正建模脚本')
  }
  const logs = Array.isArray(parsed.log) ? parsed.log.map(String) : []
  const sections = []
  if (produced.length) {
    sections.push('Bob 已生成 ' + produced.length + ' 个文件：')
    for (const item of produced) sections.push('- ' + path.basename(item.file) + '（' + formatSize(item.bytes) + '）')
  } else {
    sections.push('Bob 未能生成模型文件：')
  }
  if (partLines.length) sections.push('', '几何自检（' + partsEntries.length + ' 个零件）：', ...partLines)
  if (logs.length) sections.push('', '脚本输出：', ...logs.slice(0, 8))
  if (warnings.length) sections.push('', '需修正：', ...warnings.slice(0, MAX_WARNINGS).map((item) => '- ' + item))
  sections.push('', '注意：Bob 生成的是示意级网格与渲染图，不用于制造交付；需要工程级 STEP、公差或解析曲面时请走 CAD 建模或图纸重建。')
  const ok = produced.length > 0
  return {
    ok,
    output: sections.join('\n'),
    error: ok ? undefined : '模型生成未成功，请检查建模内容与格式选择后重试。',
    durationMs: Date.now() - started,
    deliverables,
    payload: {
      projectDir: outDir,
      scriptPath,
      produced,
      binary: binary.source,
      formats,
      preview: args.preview === true,
      scene: args.scene === true,
      warnings,
      parts: parsed.parts || {},
      elapsedMs: parsed.elapsed_ms,
      render: parsed.render,
    },
  }
}

async function executeSpec(args, ctx, config) {
  const started = Date.now()
  const topic = typeof args.topic === 'string' ? args.topic.trim().toLowerCase() : ''
  if (topic && !SPEC_TOPICS.has(topic)) {
    return { ok: false, error: '没有这个语法主题，可选 materials、scene、anim、sculta、cli、all。', durationMs: 0 }
  }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: 0 }
  const cwd = ctx && typeof ctx.workspacePath === 'string' && ctx.workspacePath ? ctx.workspacePath : process.cwd()
  const result = await runBob(binary, ['spec', ...(topic ? [topic] : [])], cwd, Number(config && config.timeoutSec) || 60)
  if (!result.ok) {
    return {
      ok: false,
      output: tail(result.stderr, 800),
      error: result.timedOut ? '读取语法参考超时，请重试。' : '未能读取 Bob 语法参考，请检查 Bob 是否安装并可正常运行。',
      durationMs: Date.now() - started,
      payload: { binary: binary.source },
    }
  }
  return { ok: true, output: tail(result.stdout, MAX_OUTPUT), durationMs: Date.now() - started, payload: { binary: binary.source, topic: topic || 'core' } }
}

async function executeInspect(args, ctx, config) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  const file = typeof args.file === 'string' ? args.file.trim() : ''
  if (!workspace || !file) return { ok: false, error: '请选择工作区内的 STL 或 OBJ 网格文件。', durationMs: 0 }
  const target = path.isAbsolute(file) ? file : path.join(workspace, file)
  const ext = path.extname(target).toLowerCase()
  if (ext !== '.stl' && ext !== '.obj') {
    return { ok: false, error: 'Bob 只能检查 STL 或 OBJ 网格文件，请先导出这两种格式。', durationMs: 0 }
  }
  if (!fs.existsSync(target)) return { ok: false, error: '文件不存在：' + target, durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: 0 }
  const result = await runBob(binary, ['inspect', path.basename(target)], path.dirname(target), Number(config && config.timeoutSec) || 60)
  if (!result.ok) {
    return {
      ok: false,
      output: tail(result.stdout, MAX_OUTPUT),
      error: result.timedOut ? '网格检查超时，请重试。' : '网格检查未完成，请确认文件是有效的 STL 或 OBJ 后重试。',
      durationMs: Date.now() - started,
      payload: { binary: binary.source },
    }
  }
  const raw = result.stdout.trim()
  const line = raw.split('\n').map((item) => item.trim()).filter(Boolean).pop() || ''
  const match = line.match(/^- .*?: V=(\d+) F=(\d+) WT=(ok|NO) NM=(\d+) B=(\d+) g=(\d+) vol=([-+0-9.eE]+) bbox=\[([-+0-9.eE]+),([-+0-9.eE]+),([-+0-9.eE]+)\]\.\.\[([-+0-9.eE]+),([-+0-9.eE]+),([-+0-9.eE]+)\]/)
  let mesh = null
  if (match) {
    const num = (value) => Number(value)
    mesh = {
      vertices: num(match[1]),
      faces: num(match[2]),
      watertight: match[3] === 'ok',
      nonManifoldEdges: num(match[4]),
      boundaryEdges: num(match[5]),
      genus: num(match[6]),
      volume: num(match[7]),
      bboxMin: [num(match[8]), num(match[9]), num(match[10])],
      bboxMax: [num(match[11]), num(match[12]), num(match[13])],
    }
  }
  const summary = mesh
    ? '网格检查：' + (mesh.watertight ? '封闭实体' : '未封闭（开放边 ' + mesh.boundaryEdges + '，非流形边 ' + mesh.nonManifoldEdges + '）')
      + (mesh.genus > 0 ? '，' + mesh.genus + ' 个通孔' : '')
      + '，顶点 ' + mesh.vertices + '，三角面 ' + mesh.faces
      + '，体积 ' + shortNumber(mesh.volume) + ' m³'
      + '，包围盒 [' + mesh.bboxMin.map(shortNumber).join(', ') + ']..[' + mesh.bboxMax.map(shortNumber).join(', ') + ']'
    : raw
  return {
    ok: true,
    output: summary,
    durationMs: Date.now() - started,
    payload: { binary: binary.source, file: target, ...(mesh ? { mesh } : {}), raw: line },
  }
}

export function apply(ctx) {
  const log = loggerOf(ctx)
  const disposers = []
  const push = (tool) => {
    try {
      disposers.push(ctx.tools.register(tool))
    } catch (error) {
      log.warn('[bob] 工具注册失败：' + String(error && error.message ? error.message : error))
    }
  }
  const config = (ctx && ctx.config && typeof ctx.config === 'object') ? ctx.config : {}

  push({
    name: TOOL_MODEL,
    description: '【Bob 示意建模与渲染】用 Bob 管道脚本（.pipe）快速生成示意级网格模型，导出 GLB/STL/OBJ，渲染 PNG/GIF，并返回水密、体积、包围盒与警告。'
      + '不是制造级：不产出 STEP / 解析曲面。尺寸按米写（60 mm 写成 0.06），Z 向上、角度用度；建模前先调用 bob_spec 取语法。'
      + '参数：script（必填）、name（输出目录名，请使用中文命名）、formats（默认 glb、stl、png）、preview（快速预览渲染）、scene（导出全部零件）。',
    parameters: {
      type: 'object',
      properties: {
        script: { type: 'string', description: 'Bob 管道脚本；模型按米、Z 向上、角度用度' },
        name: { type: 'string', description: '输出目录名，请使用中文命名；未填写时默认「示意模型」' },
        formats: { type: 'array', items: { type: 'string', enum: ['glb', 'stl', 'obj', 'png', 'gif'] }, description: '默认 glb、stl、png' },
        preview: { type: 'boolean', description: '为 true 时按快速预览渲染（400 像素、8 采样）；默认 false，按脚本 render(...) 的质量设置' },
        scene: { type: 'boolean', description: '为 true 时导出全部零件；默认只导出最后一个零件' },
      },
      required: ['script'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      try {
        return await executeModel(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  push({
    name: TOOL_SPEC,
    description: '【Bob 语法】读取 Bob 管道语言参考，建模前先调用它确认准确写法；可按需读取 materials、scene、anim、sculta、cli 或 all。',
    parameters: {
      type: 'object',
      properties: {
        topic: { type: 'string', enum: ['materials', 'scene', 'anim', 'sculta', 'cli', 'all'], description: '语法主题；不填返回核心语法' },
      },
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      try {
        return await executeSpec(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  push({
    name: TOOL_INSPECT,
    description: '【Bob 网格检查】检查导出的 STL 或 OBJ 网格是否封闭，返回顶点数、三角面数、通孔数、体积与包围盒。',
    parameters: {
      type: 'object',
      properties: { file: { type: 'string', description: '工作区相对路径的 STL 或 OBJ 文件' } },
      required: ['file'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      try {
        return await executeInspect(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  return () => {
    for (const dispose of disposers.splice(0)) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {}
    }
  }
}

export default { apply }
