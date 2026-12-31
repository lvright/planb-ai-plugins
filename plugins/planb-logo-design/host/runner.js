/**
 * Logo 设计插件的 Python 运行器与工作区路径工具。
 *
 * 技能脚本都随插件打包在 host/skill/scripts；这里只负责解释器探测、受控子进程执行、
 * 工作区路径校验与交付物登记，不修改上游脚本逻辑。
 */
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const PLUGIN_DIR = path.dirname(HERE)
export const SKILL_DIR = path.join(HERE, 'skill')
export const SCRIPTS_DIR = path.join(SKILL_DIR, 'scripts')
export const LIBRARY_DIR = path.join(SKILL_DIR, 'assets', 'library')
export const LIBRARY_SVG_DIR = path.join(LIBRARY_DIR, 'svg')
export const MAX_CHILD_OUTPUT = 8 * 1024 * 1024

const PYTHON_CANDIDATES = [
  process.env.PLANB_LOGO_PYTHON,
  'python3',
  'python',
  'py',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/opt/anaconda3/bin/python3',
  '/usr/bin/python3',
].filter((candidate) => typeof candidate === 'string' && candidate.trim() !== '')

const pythonProbeCache = new Map()
const pythonVersionCache = new Map()

export class InputError extends Error {}

export function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

export function childEnv(extra = {}) {
  const env = {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: process.env.HOME || os.homedir(),
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1',
    PYTHONDONTWRITEBYTECODE: '1',
  }
  if (process.platform === 'win32') {
    for (const key of ['USERPROFILE', 'TEMP', 'TMP', 'SystemRoot', 'SYSTEMROOT', 'ComSpec', 'COMSPEC', 'PATHEXT', 'WINDIR', 'APPDATA', 'LOCALAPPDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)']) {
      if (process.env[key]) env[key] = process.env[key]
    }
  } else {
    if (process.env.TMPDIR) env.TMPDIR = process.env.TMPDIR
    if (process.env.DISPLAY) env.DISPLAY = process.env.DISPLAY
    if (process.env.XDG_RUNTIME_DIR) env.XDG_RUNTIME_DIR = process.env.XDG_RUNTIME_DIR
  }
  return Object.assign(env, extra)
}

function probePython(candidate) {
  try {
    const probe = spawnSync(candidate, ['-c', 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)'], {
      timeout: 20000,
      env: childEnv(),
      encoding: 'utf8',
      windowsHide: true,
    })
    return probe.status === 0
  } catch {
    return false
  }
}

/** 解释器探测结果按配置缓存；配置里显式给出路径时优先尝试它，再回退到自动探测。 */
export function resolvePython(config, logger) {
  const configured = config && typeof config.pythonPath === 'string' ? config.pythonPath.trim() : ''
  const key = configured || '__auto__'
  if (pythonProbeCache.has(key)) return pythonProbeCache.get(key)
  const candidates = configured
    ? [configured, ...PYTHON_CANDIDATES.filter((item) => item !== configured)]
    : PYTHON_CANDIDATES
  let found = null
  for (const candidate of candidates) {
    if (probePython(candidate)) {
      found = candidate
      break
    }
  }
  pythonProbeCache.set(key, found)
  if (found && logger && typeof logger.info === 'function') logger.info('Logo 设计 Python 解释器已就绪', { python: found, configured: Boolean(configured) })
  if (!found && logger && typeof logger.warn === 'function') logger.warn('未找到可用的 Python 3.8+，Logo 设计脚本工具暂不可用')
  return found
}

export function pythonVersion(python) {
  if (!python) return ''
  if (pythonVersionCache.has(python)) return pythonVersionCache.get(python)
  try {
    const probe = spawnSync(python, ['-c', 'import sys; print(sys.version.split()[0])'], {
      timeout: 20000,
      env: childEnv(),
      encoding: 'utf8',
      windowsHide: true,
    })
    const version = probe.status === 0 ? String(probe.stdout || '').trim() : ''
    pythonVersionCache.set(python, version)
    return version
  } catch {
    return ''
  }
}

export function missingPythonError() {
  return new InputError('未找到可用的 Python 3.8+。请在「设置 → 插件 → Logo 设计」填写本机 Python 路径，或安装 Python 后重试；SVG 仍可直接写入工作区，但审查、渲染与导出工具需要 Python。')
}

/**
 * 执行技能脚本。stdout/stderr 按 Buffer 累积，避免多字节中文在分块边界被截断；
 * 超时会终止子进程并返回明确的 timedOut 标记，由调用方转成可行动的错误说明。
 */
export function runPython(config, logger, script, args, options = {}) {
  return new Promise((resolve, reject) => {
    const python = resolvePython(config, logger)
    if (!python) {
      reject(missingPythonError())
      return
    }
    const scriptPath = path.join(SCRIPTS_DIR, script)
    if (!fs.existsSync(scriptPath)) {
      reject(new Error('插件内置脚本缺失：' + script + '；请重新安装插件。'))
      return
    }
    const workspace = options.workspace ? path.resolve(options.workspace) : process.cwd()
    const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(1000, options.timeoutMs) : 60000
    const started = Date.now()
    let child
    try {
      child = spawn(python, [scriptPath, ...args], {
        cwd: workspace,
        env: childEnv(options.env || {}),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      reject(new Error('无法启动 Python 脚本：' + errorMessage(error)))
      return
    }
    const stdout = []
    const stderr = []
    let outputBytes = 0
    let overflow = false
    let timedOut = false
    let settled = false
    const collect = (bucket, chunk) => {
      if (settled) return
      outputBytes += chunk.length
      if (outputBytes > MAX_CHILD_OUTPUT) {
        overflow = true
        try { child.kill('SIGKILL') } catch { /* 进程可能已退出 */ }
        return
      }
      bucket.push(chunk)
    }
    child.stdout.on('data', (chunk) => collect(stdout, chunk))
    child.stderr.on('data', (chunk) => collect(stderr, chunk))
    const timer = setTimeout(() => {
      timedOut = true
      try { child.kill('SIGTERM') } catch { /* 进程可能已退出 */ }
      setTimeout(() => { try { child.kill('SIGKILL') } catch { /* 忽略强杀失败 */ } }, 1500)
    }, timeoutMs)
    const finish = (code, signal, spawnError) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      const result = {
        code,
        signal,
        timedOut,
        overflow,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
        durationMs: Math.max(0, Date.now() - started),
      }
      if (spawnError) result.spawnError = errorMessage(spawnError)
      resolve(result)
    }
    child.on('error', (error) => finish(null, null, error))
    child.on('close', (code, signal) => finish(code, signal, null))
  })
}

export function describeScriptFailure(script, result) {
  if (result.timedOut) return '脚本 ' + script + ' 执行超时（超过 ' + Math.round(result.durationMs / 1000) + ' 秒），请减少输入或调大插件超时后重试。'
  if (result.overflow) return '脚本 ' + script + ' 输出过大，已中止；请缩小输入范围后重试。'
  const raw = (result.stderr || result.stdout || result.spawnError || '').trim()
  const tail = raw.split(/\r?\n/).filter(Boolean).slice(-6).join('；')
  return '脚本 ' + script + ' 执行失败（退出码 ' + String(result.code ?? '无') + '）' + (tail ? '：' + tail : '')
}

export function assertScriptOk(script, result) {
  if (result.code === 0 && !result.timedOut && !result.overflow) return
  throw new Error(describeScriptFailure(script, result))
}

// ---------- 工作区路径

export function toPosix(value) {
  return String(value || '').split(path.sep).join('/')
}

export function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

export function workspaceRoot(runCtx) {
  const raw = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath.trim() : ''
  if (!raw) throw new InputError('缺少会话工作区：请先打开一个工作区后再使用 Logo 设计工具。')
  const abs = path.resolve(raw)
  let stat
  try {
    stat = fs.statSync(abs)
  } catch {
    throw new InputError('会话工作区不存在：' + raw)
  }
  if (!stat.isDirectory()) throw new InputError('会话工作区不是目录：' + raw)
  return abs
}

export function requireWritable(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') {
    throw new InputError('当前是只读权限模式：Logo 设计需要写入工作区，请切换到可写权限后重试。')
  }
}

function realOrResolve(target) {
  try {
    return fs.realpathSync(target)
  } catch {
    return path.resolve(target)
  }
}

/** 对尚未存在的输出路径，沿最近的存在祖先解析符号链接，再拼回剩余段，避免 /tmp → /private/tmp 误判越界。 */
function realNearest(target) {
  let current = path.resolve(target)
  const tail = []
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current)
    if (parent === current) break
    tail.unshift(path.basename(current))
    current = parent
  }
  return path.join(realOrResolve(current), ...tail)
}

function expandHomeValue(raw) {
  const value = String(raw ?? '').trim()
  if (!value) return ''
  if (value === '~' || value.startsWith('~/') || value.startsWith('~\\')) throw new InputError('不支持 ~ 路径；请使用工作区相对路径或工作区内的绝对路径。')
  if (value.includes('\0')) throw new InputError('路径包含非法字符。')
  return value
}

export function resolveInputPath(workspace, raw, options = {}) {
  const value = expandHomeValue(raw)
  const label = options.label || '文件'
  if (!value) throw new InputError('请指定' + label + '路径（工作区相对路径）。')
  const ws = path.resolve(workspace)
  const realWs = realOrResolve(ws)
  const candidate = path.isAbsolute(value) ? path.resolve(value) : path.resolve(ws, value)
  if (!isInside(ws, candidate)) throw new InputError(label + '必须位于当前工作区内：' + value)
  let stat
  try {
    stat = fs.statSync(candidate)
  } catch {
    throw new InputError(label + '不存在：' + value)
  }
  const real = fs.realpathSync(candidate)
  if (!isInside(realWs, real)) throw new InputError(label + '不能指向工作区外的符号链接：' + value)
  if (options.kind === 'dir' && !stat.isDirectory()) throw new InputError(label + '不是目录：' + value)
  if (options.kind !== 'dir' && !stat.isFile()) throw new InputError(label + '不是普通文件：' + value)
  const ext = path.extname(candidate).slice(1).toLowerCase()
  if (Array.isArray(options.extensions) && !options.extensions.includes(ext)) {
    throw new InputError(label + '格式不支持（仅支持 ' + options.extensions.map((item) => '.' + item).join(' / ') + '）：' + value)
  }
  // 返回工作区路径体系下的绝对路径，避免 macOS /tmp → /private/tmp 之类符号链接导致相对路径算成工作区外。
  return candidate
}

export function resolveOutputPath(workspace, raw, options = {}) {
  const ws = path.resolve(workspace)
  const realWs = realOrResolve(ws)
  const value = raw == null || String(raw).trim() === '' ? options.defaultPath : expandHomeValue(raw)
  if (!value) throw new InputError('缺少输出路径。')
  const candidate = path.isAbsolute(value) ? path.resolve(value) : path.resolve(ws, value)
  if (!isInside(ws, candidate)) throw new InputError('输出路径必须位于当前工作区内：' + value)
  const parent = path.dirname(candidate)
  const realParent = realNearest(parent)
  if (!isInside(realWs, realParent)) throw new InputError('输出目录不能指向工作区外：' + value)
  const ext = path.extname(candidate).slice(1).toLowerCase()
  if (Array.isArray(options.extensions) && !options.extensions.includes(ext)) {
    throw new InputError('输出文件扩展名仅支持：' + options.extensions.map((item) => '.' + item).join(' / '))
  }
  fs.mkdirSync(parent, { recursive: true })
  return candidate
}

export function resolveOutputDir(workspace, raw, options = {}) {
  const ws = path.resolve(workspace)
  const realWs = realOrResolve(ws)
  const value = raw == null || String(raw).trim() === '' ? options.defaultPath : expandHomeValue(raw)
  if (!value) throw new InputError('缺少输出目录。')
  const candidate = path.isAbsolute(value) ? path.resolve(value) : path.resolve(ws, value)
  if (!isInside(ws, candidate)) throw new InputError('输出目录必须位于当前工作区内：' + value)
  fs.mkdirSync(candidate, { recursive: true })
  const real = fs.realpathSync(candidate)
  if (!isInside(realWs, real)) throw new InputError('输出目录不能指向工作区外：' + value)
  return candidate
}

export function relativePath(workspace, target) {
  const rel = path.relative(path.resolve(workspace), target)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return toPosix(target)
  return toPosix(rel)
}

export function defaultProjectDir(workspace, inputAbs, outputSubdir = 'logo-design') {
  const ws = path.resolve(workspace)
  if (inputAbs && isInside(ws, inputAbs)) {
    const dir = path.dirname(inputAbs)
    if (dir !== ws) return dir
  }
  return path.join(ws, safeName(outputSubdir, 'logo-design'), '品牌标识')
}

export function safeName(value, fallback = '品牌标识', maxLength = 64) {
  const cleaned = String(value ?? '')
    .trim()
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/^[.\-_]+/, '')
    .replace(/[.\-_]+$/, '')
    .slice(0, maxLength)
  return cleaned || fallback
}

export function isSafeBaseName(value) {
  const name = String(value ?? '').trim()
  return Boolean(name) && name === path.basename(name) && !name.includes('..') && !/[\u0000-\u001f\u007f\\/:*?"<>|]/.test(name)
}

export function resolveDefaultWorkspace(ctx, explicit) {
  const candidates = []
  const push = (value) => {
    if (typeof value !== 'string') return
    const trimmed = value.trim()
    if (!trimmed) return
    const expanded = trimmed.replace(/^~(?=$|\/|\\)/, os.homedir())
    const abs = path.resolve(expanded)
    if (!candidates.includes(abs)) candidates.push(abs)
  }
  push(explicit)
  push(process.env.PLANB_WORKSPACE)
  push(process.env.PLANB_WORKSPACE_DIR)
  const home = (ctx && ctx.homeDir) || process.env.PLANB_HOME || process.env.PLANB_USER_DATA || path.join(os.homedir(), '.planb-dsh')
  try {
    const state = JSON.parse(fs.readFileSync(path.join(home, 'planb-state.json'), 'utf8'))
    const workspaces = state && Array.isArray(state.workspaces) ? state.workspaces : []
    const active = workspaces.find((item) => item && item.id === state.defaultWorkspaceId) || workspaces[0]
    if (active && typeof active.path === 'string') push(active.path)
  } catch {
    // 状态文件不可用时继续使用环境变量与 home 默认工作区。
  }
  push(path.join(home, 'workspace'))
  push(process.cwd())
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isDirectory()) return candidate
    } catch {
      // 尝试下一个候选。
    }
  }
  return candidates[0] || process.cwd()
}

export function readPngSize(file) {
  try {
    const fd = fs.openSync(file, 'r')
    const head = Buffer.alloc(24)
    fs.readSync(fd, head, 0, 24, 0)
    fs.closeSync(fd)
    if (head.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null
    return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) }
  } catch {
    return null
  }
}

export function formatBytes(value) {
  const size = Number(value) || 0
  if (size < 1024) return size + ' B'
  if (size < 1024 * 1024) return (size / 1024).toFixed(size < 10240 ? 1 : 0) + ' KB'
  return (size / 1024 / 1024).toFixed(2) + ' MB'
}

export function deliverableOf(file, description, kindOverride) {
  try {
    const stat = fs.statSync(file)
    const ext = path.extname(file).slice(1).toLowerCase()
    const kind = kindOverride || (ext === 'md' || ext === 'markdown' ? 'md' : ext === 'pdf' ? 'pdf' : ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) ? 'image' : ['svg', 'dxf'].includes(ext) ? 'drawing' : 'other')
    return {
      id: 'logo-' + crypto.createHash('sha1').update(String(file) + stat.size + stat.mtimeMs).digest('hex').slice(0, 12),
      name: path.basename(file),
      path: file,
      kind,
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

export function scriptTitles(workspace, output) {
  const lines = String(output || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const files = []
  for (const line of lines) {
    const match = line.match(/^wrote\s+(.+?)(?:\s+\d+×\d+\s+via\s+[\w-]+)?$/)
    if (match) files.push(match[1].trim())
  }
  return { lines, files, workspace }
}
