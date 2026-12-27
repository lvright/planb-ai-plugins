/**
 * Sculta 结构探索与分析接入。
 *
 * Sculta 以外部进程运行，插件不携带 GPL 引擎。宿主只负责脚本落盘、参数约束、
 * 工作区边界和结果翻译。制造级 STEP、公差与工程图纸仍由 CADQuery / OCCT 负责。
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'

const TOOL_MODEL = 'sculta_model'
const TOOL_SPEC = 'sculta_spec'
const TOOL_LINT = 'sculta_lint'
const TOOL_INSPECT = 'sculta_inspect'
const FORMAT_EXT = {
  step: '.step', stl: '.stl', glb: '.glb', obj: '.obj', '3mf': '.3mf', png: '.png', svg: '.svg',
}
const MESH_EXTENSIONS = new Set(['.glb', '.gltf', '.stl', '.obj', '.3mf'])
const SPEC_TOPICS = new Set(['deform', 'curves', 'uv', 'remesh', 'scene', 'stdlib', 'limits', 'patterns'])
const MAX_SCRIPT = 200000
const MAX_OUTPUT = 200000
const MAX_STDERR = 24000
const DEFAULT_FORMATS = ['step', 'glb', 'png']

function loggerOf(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function childEnv() {
  const home = process.env.HOME || process.env.USERPROFILE || ''
  const current = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  const extra = [home ? path.join(home, '.local', 'bin') : '', '/usr/local/bin', '/opt/homebrew/bin', '/usr/bin', '/bin'].filter(Boolean)
  return { PATH: [...new Set([...current, ...extra])].join(path.delimiter), HOME: home, LANG: process.env.LANG || 'en_US.UTF-8', NO_COLOR: '1', PYTHONIOENCODING: 'utf-8' }
}

function isExecutable(file) {
  try {
    const stat = fs.statSync(file)
    return stat.isFile() && (process.platform === 'win32' || (stat.mode & 0o111) !== 0)
  } catch { return false }
}

function expandHome(value) {
  const home = process.env.HOME || process.env.USERPROFILE || ''
  return home ? value.replace(/^~(?=$|[\\/])/, home) : value
}

function findOnPath(names) {
  const env = childEnv()
  for (const dir of String(env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const name of names) {
      const candidate = path.join(dir, name)
      if (isExecutable(candidate)) return candidate
    }
  }
  return ''
}

function resolveBinary(config) {
  const configured = config && typeof config.scultaPath === 'string' ? expandHome(config.scultaPath.trim()) : ''
  if (configured && isExecutable(configured)) return { command: configured, source: 'config' }
  const explicit = expandHome(String(process.env.PLANB_SCULTA_BIN || '').trim())
  if (explicit && isExecutable(explicit)) return { command: explicit, source: 'env' }
  const names = process.platform === 'win32'
    ? ['sculta.exe', 'sculta.cmd', 'sculta.bat', 'sculta', 'forma.exe', 'forma']
    : ['sculta', 'forma']
  const found = findOnPath(names)
  return found ? { command: found, source: 'path' } : null
}

function missingBinaryError() {
  return '未找到 Sculta 可执行文件。请从 Sculta 官方 Release 安装，或在「设置 → 插件 → Sculta 结构建模与分析」中填写绝对路径，也可以设置环境变量 PLANB_SCULTA_BIN。'
}

function runBinary(binary, args, cwd, timeoutSec) {
  return new Promise((resolve) => {
    const started = Date.now()
    let stdout = ''
    let stderr = ''
    let child = null
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => {
      try {
        if (child && process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL')
        else if (child) child.kill('SIGKILL')
      } catch {}
      finish({ ok: false, timedOut: true, code: null, stdout, stderr, durationMs: Date.now() - started })
    }, Math.max(5, Number(timeoutSec) || 180) * 1000)
    try {
      child = spawn(binary.command, args, { cwd, env: childEnv(), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: process.platform !== 'win32' })
      child.stdout.on('data', (chunk) => { if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8') })
      child.stderr.on('data', (chunk) => { if (stderr.length < MAX_STDERR) stderr += chunk.toString('utf8') })
      child.on('error', (error) => finish({ ok: false, timedOut: false, code: null, stdout, stderr: stderr + '\n' + String(error), durationMs: Date.now() - started }))
      child.on('close', (code) => finish({ ok: code === 0, timedOut: false, code, stdout, stderr, durationMs: Date.now() - started }))
    } catch (error) {
      finish({ ok: false, timedOut: false, code: null, stdout, stderr: String(error), durationMs: Date.now() - started })
    }
  })
}

function parseJsonOutput(text) {
  const lines = String(text || '').trim().split('\n').map((line) => line.trim()).filter(Boolean)
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    try { return JSON.parse(lines[index]) } catch {}
  }
  return null
}

function tail(text, limit) {
  const value = String(text || '').trim()
  return value.length > limit ? value.slice(-limit) : value
}

function safeName(value, fallback) {
  const cleaned = String(value || '').trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (cleaned || fallback).slice(0, 60)
}

function inside(root, target) {
  return target === root || target.startsWith(root + path.sep)
}

function workspaceRoot(workspace) {
  if (typeof workspace !== 'string' || !workspace.trim()) return null
  try { return fs.realpathSync(path.resolve(workspace)) } catch { return null }
}

function existingWorkspaceFile(workspace, value, label) {
  const root = workspaceRoot(workspace)
  if (!root || typeof value !== 'string' || !value.trim() || path.isAbsolute(value)) return { error: '请提供工作区内的' + label + '相对路径。' }
  const candidate = path.resolve(root, value)
  if (!inside(root, candidate)) return { error: label + '不能离开当前工作区。' }
  try {
    const real = fs.realpathSync(candidate)
    if (!inside(root, real)) return { error: label + '不能通过符号链接指向工作区外。' }
    return { path: real }
  } catch { return { error: label + '不存在：' + value } }
}

async function outputDirectory(workspace, name) {
  const root = workspaceRoot(workspace)
  if (!root) throw new Error('缺少有效的会话工作区。')
  const base = path.join(root, 'sculta')
  await fsp.mkdir(base, { recursive: true })
  const baseReal = await fsp.realpath(base)
  if (!inside(root, baseReal)) throw new Error('Sculta 输出目录不能通过符号链接离开工作区。')
  const dir = path.join(baseReal, safeName(name, '结构模型'))
  await fsp.mkdir(dir, { recursive: true })
  const real = await fsp.realpath(dir)
  if (!inside(root, real)) throw new Error('Sculta 输出目录不能通过符号链接离开工作区。')
  return real
}

function deliverable(file, format) {
  try {
    const stat = fs.statSync(file)
    return { id: 'sculta-' + Math.random().toString(36).slice(2, 10), name: path.basename(file), path: file, kind: format === 'png' || format === 'svg' ? 'image' : 'drawing', size: stat.size, createdAt: Date.now(), description: 'Sculta 结构探索结果（' + format + '）' }
  } catch { return null }
}

function modelOutput(args, format, file, unit) {
  const common = ['eval', '--json', '--no-fs', '--unit', unit]
  common.push(args.strict === false ? '--no-strict' : '--strict')
  if (args.scene === true) common.push('--scene')
  if (format === 'png') common.push('--render', path.basename(file))
  else if (format === 'svg') common.push('--draw', path.basename(file))
  else common.push('--out', path.basename(file))
  common.push('模型.sculta')
  return common
}

async function executeModel(args, ctx, config) {
  const started = Date.now()
  const script = typeof args.script === 'string' ? args.script : ''
  if (!script.trim()) return { ok: false, error: '缺少建模内容：请先查看 sculta_spec，再提供结构描述或管道脚本。', durationMs: 0 }
  if (script.length > MAX_SCRIPT) return { ok: false, error: '建模内容过长，请精简后重试。', durationMs: 0 }
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: Date.now() - started }
  const requested = Array.isArray(args.formats) && args.formats.length ? args.formats.map((item) => String(item || '').trim().toLowerCase()) : DEFAULT_FORMATS
  if (requested.some((format) => !Object.prototype.hasOwnProperty.call(FORMAT_EXT, format))) return { ok: false, error: '不支持的导出格式。可选 step、stl、glb、obj、3mf、png、svg。', durationMs: 0 }
  const formats = [...new Set(requested)]
  const unit = args.unit === 'm' || args.unit === 'mm' ? args.unit : (config && config.unit === 'm' ? 'm' : 'mm')
  let outDir
  try { outDir = await outputDirectory(workspace, args.name) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : String(error), durationMs: Date.now() - started } }
  const scriptPath = path.join(outDir, '模型.sculta')
  const outputFiles = formats.map((format) => path.join(outDir, '模型' + FORMAT_EXT[format]))
  try {
    await fsp.writeFile(scriptPath, script.endsWith('\n') ? script : script + '\n', 'utf8')
    for (const file of outputFiles) await fsp.rm(file, { force: true })
  } catch (error) { return { ok: false, error: '无法写入 Sculta 工作文件：' + String(error), durationMs: Date.now() - started } }
  const produced = []
  const logs = []
  let report = null
  for (const format of formats) {
    const file = path.join(outDir, '模型' + FORMAT_EXT[format])
    const result = await runBinary(binary, modelOutput(args, format, file, unit), outDir, Number(config && config.timeoutSec) || 180)
    const parsed = parseJsonOutput(result.stdout)
    if (parsed) report = parsed
    if (!result.ok || !fs.existsSync(file)) {
      logs.push('[' + format + '] ' + (result.timedOut ? '执行超时' : '退出码 ' + result.code) + '\n' + tail(result.stderr || result.stdout, 1000))
      break
    }
    try {
      const stat = fs.statSync(file)
      if (stat.size === 0) throw new Error('空文件')
      produced.push({ format, file, bytes: stat.size })
    } catch (error) { logs.push('[' + format + '] 输出文件无效：' + String(error)); break }
  }
  if (logs.length || produced.length !== formats.length) {
    for (const item of produced) await fsp.rm(item.file, { force: true }).catch(() => undefined)
    return { ok: false, error: 'Sculta 未完成：' + tail(logs.join('\n'), 1800), output: tail(logs.join('\n'), MAX_OUTPUT), durationMs: Date.now() - started, payload: { projectDir: outDir, scriptPath, produced: [], binary: binary.source, unit } }
  }
  const deliverables = produced.map((item) => deliverable(item.file, item.format)).filter(Boolean)
  const parts = report && report.parts && typeof report.parts === 'object' ? report.parts : {}
  const warnings = report && Array.isArray(report.warnings) ? report.warnings.map(String) : []
  const summary = ['Sculta 已生成 ' + produced.length + ' 个文件（' + binary.source + ' 运行）：']
  summary.push(...produced.map((item) => '- ' + path.basename(item.file) + '（' + Math.round(item.bytes / 1024) + ' KB）'))
  if (Object.keys(parts).length) summary.push('', '结构检查：' + Object.keys(parts).length + ' 个零件，' + (warnings.length ? '有 ' + warnings.length + ' 条警告。' : '未发现引擎警告。'))
  summary.push('', '说明：Sculta 适合结构方案和特征探索。未经过公差、材料、加工和工程图纸校核的结果不能直接用于制造。')
  return { ok: true, output: summary.join('\n'), durationMs: Date.now() - started, deliverables, payload: { projectDir: outDir, scriptPath, produced, binary: binary.source, unit, scene: args.scene === true, parts, warnings, elapsedMs: report && report.elapsed_ms } }
}

async function executeSpec(args, ctx, config) {
  const started = Date.now()
  const topic = typeof args.topic === 'string' ? args.topic.trim().toLowerCase() : ''
  if (topic && !SPEC_TOPICS.has(topic)) return { ok: false, error: '没有这个语法主题，可选 deform、curves、uv、remesh、scene、stdlib、limits。', durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: Date.now() - started }
  const result = await runBinary(binary, ['spec', ...(topic ? [topic] : [])], ctx && ctx.workspacePath ? ctx.workspacePath : process.cwd(), Number(config && config.timeoutSec) || 60)
  if (!result.ok) return { ok: false, error: '读取 Sculta 语法失败：' + tail(result.stderr || result.stdout, 900), durationMs: Date.now() - started, payload: { binary: binary.source } }
  return { ok: true, output: tail(result.stdout, MAX_OUTPUT), durationMs: Date.now() - started, payload: { binary: binary.source, topic: topic || 'core' } }
}

async function executeLint(args, ctx, config) {
  const started = Date.now()
  const resolved = existingWorkspaceFile(ctx && ctx.workspacePath, args && args.file, '.sculta 脚本')
  if (resolved.error) return { ok: false, error: resolved.error, durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: Date.now() - started }
  const result = await runBinary(binary, ['lint', '--json', '--no-fs', '--unit', config && config.unit === 'm' ? 'm' : 'mm', resolved.path], path.dirname(resolved.path), Number(config && config.timeoutSec) || 180)
  const report = parseJsonOutput(result.stdout)
  if (!report) return { ok: false, error: 'Sculta 检查没有返回结构化结果：' + tail(result.stderr || result.stdout, 900), durationMs: Date.now() - started }
  const findings = Array.isArray(report.findings) ? report.findings : []
  const contacts = Array.isArray(report.contacts) ? report.contacts : []
  const output = (report.clean === true ? '几何与装配检查通过。' : '几何与装配检查发现 ' + findings.length + ' 条问题。') + (contacts.length ? '\n接触关系：' + contacts.length + ' 组。' : '') + (findings.length ? '\n' + findings.slice(0, 12).map((item) => '- ' + String(item.message || item.code || JSON.stringify(item))).join('\n') : '')
  return { ok: result.ok || report.clean === false, output, error: result.ok || report.clean === false ? undefined : 'Sculta 检查失败。', durationMs: Date.now() - started, payload: report }
}

function inspectSummary(report) {
  const features = report && report.features ? report.features : {}
  const invariants = report && report.invariants ? report.invariants : {}
  const size = Array.isArray(features.size) ? features.size.map((value) => Number(value).toFixed(3)).join(' × ') : '未知'
  const bores = Array.isArray(features.cylinders) ? features.cylinders.filter((item) => item && item.kind === 'bore') : []
  const wall = features.wall_thickness && Number.isFinite(Number(features.wall_thickness.min)) ? '，最小壁厚 ' + Number(features.wall_thickness.min).toFixed(3) + ' ' + (report.unit || 'mm') : ''
  return '网格特征：外形 ' + size + ' ' + (report.unit || 'mm') + '，' + (invariants.watertight ? '封闭实体' : '未封闭') + '，识别到 ' + bores.length + ' 个通孔' + wall + '。'
}

async function executeInspect(args, ctx, config) {
  const started = Date.now()
  const resolved = existingWorkspaceFile(ctx && ctx.workspacePath, args && args.file, '网格文件')
  if (resolved.error) return { ok: false, error: resolved.error, durationMs: 0 }
  if (!MESH_EXTENSIONS.has(path.extname(resolved.path).toLowerCase())) return { ok: false, error: 'Sculta 网格检查支持 GLB、GLTF、STL、OBJ 或 3MF，不支持当前文件格式。', durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: missingBinaryError(), durationMs: Date.now() - started }
  const unit = args && (args.unit === 'm' || args.unit === 'mm') ? args.unit : 'mm'
  const result = await runBinary(binary, ['inspect', '--json', '--unit', unit, path.basename(resolved.path)], path.dirname(resolved.path), Number(config && config.timeoutSec) || 180)
  const report = parseJsonOutput(result.stdout)
  if (!result.ok || !report || report.ok === false) return { ok: false, error: 'Sculta 网格检查失败：' + tail((report && report.error) || result.stderr || result.stdout, 900), durationMs: Date.now() - started, payload: { binary: binary.source } }
  return { ok: true, output: inspectSummary(report), durationMs: Date.now() - started, payload: { ...report, binary: binary.source, file: resolved.path } }
}

export function apply(ctx) {
  const log = loggerOf(ctx)
  const config = ctx && ctx.config && typeof ctx.config === 'object' ? ctx.config : {}
  const disposers = []
  const register = (tool) => {
    try { disposers.push(ctx.tools.register(tool)) } catch (error) { log.warn('[sculta] 工具注册失败：' + String(error)) }
  }
  register({
    name: TOOL_MODEL,
    description: '【Sculta 结构探索】用 Sculta 管道脚本按毫米生成快速结构方案，支持 STEP/GLB/STL/OBJ/3MF、PNG、SVG，支持整套 scene。结果适合方案探索，不替代 CADQuery 制造级建模。',
    parameters: { type: 'object', properties: { script: { type: 'string', description: 'Sculta-Pipe 脚本，例如 plate = box(60,40,10) | cut(cyl(10,20))' }, name: { type: 'string', description: '输出目录名，建议使用中文业务名称' }, formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'glb', 'obj', '3mf', 'png', 'svg'] }, description: '默认 step、glb、png' }, unit: { type: 'string', enum: ['mm', 'm'], description: '默认 mm' }, scene: { type: 'boolean', description: '是否导出全部命名零件，默认 false' }, strict: { type: 'boolean', description: '是否启用封闭实体严格检查，默认 true' } }, required: ['script'], additionalProperties: false },
    async execute(args = {}, runCtx) { try { return await executeModel(args, runCtx || ctx, config) } catch (error) { return { ok: false, error: String(error), durationMs: 0 } } },
  })
  register({
    name: TOOL_SPEC,
    description: '【Sculta 语法】读取结构建模管道语言参考，建模前先调用；可选 deform、curves、uv、remesh、scene、stdlib、limits。',
    parameters: { type: 'object', properties: { topic: { type: 'string' } }, additionalProperties: false },
    async execute(args = {}, runCtx) { try { return await executeSpec(args, runCtx || ctx, config) } catch (error) { return { ok: false, error: String(error), durationMs: 0 } } },
  })
  register({
    name: TOOL_LINT,
    description: '【Sculta 结构检查】检查 .sculta 脚本的封闭性、实体干涉和装配接触关系。发现问题时返回 findings，工具本身仍成功返回检查结果。',
    parameters: { type: 'object', properties: { file: { type: 'string', description: '工作区相对路径的 .sculta 脚本' } }, required: ['file'], additionalProperties: false },
    async execute(args = {}, runCtx) { try { return await executeLint(args, runCtx || ctx, config) } catch (error) { return { ok: false, error: String(error), durationMs: 0 } } },
  })
  register({
    name: TOOL_INSPECT,
    description: '【Sculta 特征检查】分析 GLB、GLTF、STL、OBJ 或 3MF 网格的外形、平面、圆柱孔、壁厚和封闭性，结果是估算与网格特征，不是制造判定。',
    parameters: { type: 'object', properties: { file: { type: 'string', description: '工作区相对路径的网格文件' }, unit: { type: 'string', enum: ['mm', 'm'] } }, required: ['file'], additionalProperties: false },
    async execute(args = {}, runCtx) { try { return await executeInspect(args, runCtx || ctx, config) } catch (error) { return { ok: false, error: String(error), durationMs: 0 } } },
  })
  return () => { for (const dispose of disposers.splice(0)) { try { if (typeof dispose === 'function') dispose() } catch {} } }
}

export default { apply }
