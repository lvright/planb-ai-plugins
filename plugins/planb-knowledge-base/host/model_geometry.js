'use strict'

/**
 * 知识库三维模型几何桥：探测带 OCP 的 Python，调用 native/model_inspect.py 读取真实几何统计
 *
 * 只增强 STEP/IGES/STL 的元数据；依赖缺失、超时、脚本报错都返回 null，
 * 训练仍然保留纯文件头抽取结果，不阻断入索引。
 */

const { execFile, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const RESULT_PREFIX = 'MODEL_INFO_RESULT '
const DEFAULT_SCRIPT = path.join(__dirname, '..', 'native', 'model_inspect.py')
const PROBE_ARGS = ['-c', 'from OCP.STEPControl import STEPControl_Reader; from OCP.BRepMesh import BRepMesh_IncrementalMesh']
const PROBE_TIMEOUT = 15000
const INSPECT_TIMEOUT = 60000
const MAX_BUFFER = 8 * 1024 * 1024
const MODEL_EXTENSIONS = new Set(['step', 'stp', 'iges', 'igs', 'stl'])
const PYTHON_CANDIDATES = [
  'python3',
  '/opt/anaconda3/bin/python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
]

/** 探针失败原因只取最后一行，避免把整段 stderr 塞进训练日志 */
function probeErrorText(error) {
  if (!error) return ''
  if (error.code === 'ENOENT') return '命令不存在'
  if (error.code === 'ETIMEDOUT' || error.killed) return '探测超时'
  const stderr = typeof error.stderr === 'string' ? error.stderr.trim() : ''
  if (stderr) {
    const lines = stderr.split(/\r?\n/).filter(Boolean)
    return String(lines[lines.length - 1] || '').slice(0, 160)
  }
  return String(error.message || error).slice(0, 160)
}

/** 只认最后一行带前缀的输出 */
function parseResult(stdout) {
  const lines = String(stdout || '').split(/\r?\n/)
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]
    if (!line || !line.startsWith(RESULT_PREFIX)) continue
    try {
      return JSON.parse(line.slice(RESULT_PREFIX.length))
    } catch {
      return null
    }
  }
  return null
}

/**
 * 创建三维几何检查器
 * @param {object} [options] pythonPath / scriptPath / timeoutMs / logger
 * @returns {{ status: Function, available: Function, inspect: Function }}
 */
function createModelInspector(options = {}) {
  const settings = {
    pythonPath: typeof options.pythonPath === 'string' ? options.pythonPath.trim() : '',
    scriptPath: typeof options.scriptPath === 'string' && options.scriptPath.trim()
      ? path.resolve(options.scriptPath.trim())
      : DEFAULT_SCRIPT,
    timeoutMs: Number.isFinite(Number(options.timeoutMs)) && Number(options.timeoutMs) > 0
      ? Math.min(Number(options.timeoutMs), 600000)
      : INSPECT_TIMEOUT,
    logger: options.logger || null,
  }
  let cachedStatus = null

  function logInfo(message) {
    if (!settings.logger || typeof settings.logger.info !== 'function') return
    try { settings.logger.info(message) } catch { /* 日志失败不影响识别 */ }
  }

  function logWarn(message) {
    if (!settings.logger || typeof settings.logger.warn !== 'function') return
    try { settings.logger.warn(message) } catch { /* 日志失败不影响识别 */ }
  }

  function probe(force) {
    if (cachedStatus && !force) return cachedStatus
    if (!fs.existsSync(settings.scriptPath)) {
      cachedStatus = { available: false, python: '', engine: '', reason: '找不到几何解析脚本：' + settings.scriptPath }
      return cachedStatus
    }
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
    let lastError = ''
    for (const candidate of candidates) {
      try {
        execFileSync(candidate, PROBE_ARGS, {
          timeout: PROBE_TIMEOUT,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
        cachedStatus = { available: true, python: candidate, engine: 'OCP/OCCT', reason: '' }
        logInfo('知识库三维几何解析就绪：' + candidate)
        return cachedStatus
      } catch (error) {
        lastError = probeErrorText(error)
      }
    }
    cachedStatus = {
      available: false,
      python: '',
      engine: '',
      reason: '没有可 import OCP 的 Python（已尝试 ' + candidates.join('、') + '）' + (lastError ? '；最后错误：' + lastError : ''),
    }
    logWarn('知识库三维几何解析不可用：' + cachedStatus.reason)
    return cachedStatus
  }

  function inspect(absPath, ext) {
    const target = typeof absPath === 'string' ? absPath.trim() : ''
    const normalizedExt = String(ext || '').trim().toLowerCase()
    if (!target || !MODEL_EXTENSIONS.has(normalizedExt)) return Promise.resolve(null)
    const status = probe()
    if (!status.available) return Promise.resolve(null)
    if (!fs.existsSync(target)) return Promise.resolve(null)
    return new Promise((resolve) => {
      execFile(status.python, [settings.scriptPath, target, normalizedExt], {
        timeout: settings.timeoutMs,
        maxBuffer: MAX_BUFFER,
        encoding: 'utf8',
        windowsHide: true,
      }, (error, stdout, stderr) => {
        if (error) {
          logWarn('知识库三维几何解析失败（' + normalizedExt + '）：' + (error.killed ? '超时 ' + settings.timeoutMs + 'ms' : probeErrorText(error)))
          resolve(null)
          return
        }
        const result = parseResult(stdout)
        if (!result || result.ok !== true) {
          const reason = result && result.error ? String(result.error) : (typeof stderr === 'string' && stderr.trim() ? stderr.trim().slice(-240) : '解析不到 MODEL_INFO_RESULT 输出')
          logWarn('知识库三维几何解析失败（' + normalizedExt + '）：' + reason)
          resolve(null)
          return
        }
        resolve(result)
      })
    })
  }

  return {
    status(force) {
      return { ...probe(Boolean(force)) }
    },
    available(force) {
      return probe(Boolean(force)).available
    },
    inspect,
  }
}

module.exports = { createModelInspector, MODEL_EXTENSIONS }
