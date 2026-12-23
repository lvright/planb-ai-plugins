/**
 * Python 子进程桥。
 *
 * 几何分析、STEP/STL 导出与 DXF 转 PDF 都走 Python：插件宿主只做编排与数据转换，
 * 不在 Node 里假装能算几何。子进程只继承白名单环境变量，请求/结果走临时文件，
 * 超时直接杀进程，避免一次坏输入拖住宿主。
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PYTHON_CANDIDATES = [
  process.env.PLANB_MOLD_PYTHON,
  process.env.PLANB_CADQUERY_PYTHON,
  'python', 'python3', 'py',
  '/opt/anaconda3/bin/python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
].filter((candidate) => typeof candidate === 'string' && candidate.trim() !== '')

let detected = null

function tmpRoot() {
  const dir = path.join(os.tmpdir(), 'planb-injection-mold')
  try {
    fs.mkdirSync(dir, { recursive: true })
  } catch {
    return os.tmpdir()
  }
  return dir
}

/** 子进程只需要这些变量：不传 API Key、代理与模型凭据。 */
export function childEnv(extra = {}) {
  const env = {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: process.env.HOME || os.homedir(),
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    // DXF 写出涉及 dict/set 遍历，固定哈希种子保证同一输入输出字节一致
    PYTHONHASHSEED: '0',
    MPLCONFIGDIR: path.join(tmpRoot(), 'mpl'),
  }
  if (process.platform === 'win32') {
    env.USERPROFILE = process.env.USERPROFILE || env.HOME
    env.TEMP = process.env.TEMP || os.tmpdir()
    env.TMP = process.env.TMP || os.tmpdir()
  }
  fs.mkdirSync(env.MPLCONFIGDIR, { recursive: true })
  return { ...env, ...extra }
}

function probeModules(command, modules) {
  const script = [
    'import importlib.util as u, sys, json',
    'mods = ' + JSON.stringify(modules),
    'missing = [m for m in mods if not u.find_spec(m)]',
    'print(json.dumps({"missing": missing}))',
    'sys.exit(0 if not missing else 3)',
  ].join('; ')
  try {
    const probe = spawnSync(command, ['-c', script], { timeout: 30000, env: childEnv(), encoding: 'utf8', windowsHide: true })
    if (probe.status === 0) {
      let missing = []
      try {
        missing = JSON.parse(String(probe.stdout || '{}').trim()).missing || []
      } catch {
        missing = []
      }
      return { ok: true, missing }
    }
    if (probe.status === 3) {
      try {
        return { ok: false, missing: JSON.parse(String(probe.stdout || '{}').trim()).missing || [] }
      } catch {
        return { ok: false, missing: modules }
      }
    }
    return { ok: false, missing: modules, error: String(probe.stderr || '').slice(-300) }
  } catch (error) {
    return { ok: false, missing: modules, error: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * 找到能导入 cadquery/OCP/ezdxf/numpy 的 Python；fitz 只影响 PDF 输入，单独标记。
 * 结果按进程缓存，避免每次工具调用都探测一遍。
 */
export function resolvePython(config, logger) {
  if (detected !== null) return detected
  const configured = config && typeof config.pythonPath === 'string' ? config.pythonPath.trim() : ''
  const candidates = configured !== ''
    ? [configured, ...PYTHON_CANDIDATES.filter((candidate) => candidate !== configured)]
    : PYTHON_CANDIDATES
  for (const candidate of candidates) {
    const probe = probeModules(candidate, ['cadquery', 'OCP', 'ezdxf', 'numpy'])
    if (probe.ok) {
      const extra = probeModules(candidate, ['fitz', 'matplotlib'])
      detected = {
        command: candidate,
        modules: { cadquery: true, OCP: true, ezdxf: true, numpy: true, fitz: Boolean(extra.ok), matplotlib: Boolean(extra.ok) },
        missingOptional: extra.missing || [],
      }
      if (logger && typeof logger.info === 'function') {
        logger.info('注塑模具插件 Python 环境就绪', { python: candidate, missingOptional: detected.missingOptional })
      }
      return detected
    }
  }
  const fallback = { command: '', modules: { cadquery: false, OCP: false, ezdxf: false, numpy: false, fitz: false, matplotlib: false }, missingOptional: [] }
  detected = fallback
  if (logger && typeof logger.warn === 'function') {
    logger.warn('未找到同时包含 cadquery/OCP/ezdxf/numpy 的 Python', { tried: candidates.length })
  }
  return detected
}

export function resetPythonDetection() {
  detected = null
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/**
 * 调用一个 Python 辅助进程（--input/--output 文件协议）。
 * 返回 { ok, payload, stdout, stderr, code }；不抛异常，调用方决定如何降级。
 */
export async function runPythonHelper({ helperPath, request, pythonPath, timeoutMs = 180000, logger = null }) {
  if (!helperPath || !fs.existsSync(helperPath)) {
    if (logger && typeof logger.warn === 'function') logger.warn('找不到几何计算组件', { helper: String(helperPath) })
    return { ok: false, payload: null, stdout: '', stderr: '找不到几何计算组件，请检查插件安装是否完整。', code: -1 }
  }
  const command = pythonPath || (resolvePython(null, logger) || {}).command || 'python3'
  const stamp = process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)
  const requestFile = path.join(tmpRoot(), 'request-' + stamp + '.json')
  const resultFile = path.join(tmpRoot(), 'result-' + stamp + '.json')
  try {
    fs.writeFileSync(requestFile, JSON.stringify(request), 'utf8')
  } catch (error) {
    if (logger && typeof logger.warn === 'function') logger.warn('写入几何计算请求失败', { detail: error instanceof Error ? error.message : String(error) })
    return { ok: false, payload: null, stdout: '', stderr: '几何计算请求准备失败，请检查临时目录权限后重试。', code: -1 }
  }
  const cleanup = () => {
    for (const file of [requestFile, resultFile]) {
      try { fs.rmSync(file, { force: true }) } catch { /* 临时文件清理失败不影响结果 */ }
    }
  }
  return await new Promise((resolve) => {
    let stdout = ''
    let stderr = ''
    let settled = false
    let timer = null
    let child = null
    const finish = (payload) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      cleanup()
      resolve(payload)
    }
    try {
      child = spawn(command, [helperPath, '--input', requestFile, '--output', resultFile], {
        cwd: path.dirname(helperPath),
        env: childEnv(),
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (error) {
      if (logger && typeof logger.warn === 'function') logger.warn('无法启动几何计算组件', { detail: error instanceof Error ? error.message : String(error) })
      finish({ ok: false, payload: null, stdout: '', stderr: '无法启动几何计算环境，请在插件设置中检查计算环境配置。', code: -1 })
      return
    }
    const capture = (chunk) => {
      const text = chunk.toString('utf8')
      if (stdout.length < 256 * 1024) stdout += text
      if (stderr.length < 64 * 1024) stderr += text
    }
    child.stdout.on('data', capture)
    child.stderr.on('data', capture)
    child.on('error', (error) => {
      if (logger && typeof logger.warn === 'function') logger.warn('无法启动几何计算组件', { detail: error instanceof Error ? error.message : String(error) })
      finish({ ok: false, payload: null, stdout, stderr: stderr + '无法启动几何计算环境，请在插件设置中检查计算环境配置。', code: -1 })
    })
    timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch { /* 进程可能已退出 */ }
      finish({ ok: false, payload: null, stdout, stderr: stderr + '几何计算超时（' + Math.round(timeoutMs / 1000) + ' 秒），请稍后重试或简化输入。', code: -2 })
    }, Math.max(5000, Number(timeoutMs) || 180000))
    child.on('close', (code) => {
      if (settled) return
      const payload = readJson(resultFile)
      if (payload && typeof payload === 'object') {
        const ok = payload.ok !== false && (code === 0 || payload.ok === true)
        finish({ ok, payload, stdout, stderr, code: code === null ? -1 : code })
        return
      }
      const detail = String(stderr || '').trim().slice(-1200)
      if (logger && typeof logger.warn === 'function') logger.warn('几何计算组件执行失败', { code, detail })
      finish({
        ok: false,
        payload: null,
        stdout,
        stderr,
        code: code === null ? -1 : code,
        error: code === 2
          ? '几何计算依赖缺失，请在插件设置中检查计算环境或安装所需组件后重试。'
          : '几何计算未完成，请稍后重试或检查输入文件是否有效。',
      })
    })
  })
}

export { PYTHON_CANDIDATES }
