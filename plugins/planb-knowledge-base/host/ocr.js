'use strict'

/**
 * 知识库 OCR 宿主桥
 *
 * 宿主只做解释器探测与子进程编排，识别本身交给 native/ocr_drawings.py（macOS Vision）。
 * OCR 是增强能力而非必需能力：依赖缺失、超时、脚本报错都返回 null 并交给 logger，
 * 让训练流程继续按“没有文本层”降级，而不是因为一张扫描件让整库训练失败。
 */

const { execFile, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const RESULT_PREFIX = 'KB_OCR_RESULT '
const ENGINE = 'macos-vision'
const DEFAULT_SCRIPT = path.join(__dirname, '..', 'native', 'ocr_drawings.py')
const DEFAULT_IMAGE_TIMEOUT = 30000
const DEFAULT_PDF_TIMEOUT = 120000
const DEFAULT_MAX_PAGES = 3
const DEFAULT_DPI = 140
const DEFAULT_LANGUAGES = ['zh-Hans', 'en-US']
const PROBE_TIMEOUT = 5000
const PROBE_ARGS = ['-c', 'import Quartz, Vision']
const MAX_BUFFER = 8 * 1024 * 1024
const PYTHON_CANDIDATES = [
  'python3',
  '/opt/anaconda3/bin/python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
]

/** 把选项夹到整数区间，非法值回退默认；OCR 参数不合法时宁可用默认也不抛错。 */
function clampInt(value, fallback, low, high) {
  const number = Number.parseInt(value, 10)
  if (!Number.isFinite(number)) return fallback
  return Math.min(high, Math.max(low, number))
}

function normalizeLanguages(value) {
  const items = []
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = typeof item === 'string' ? item.trim() : ''
      if (text && !items.includes(text)) items.push(text)
    }
  }
  return items.length ? items.slice(0, 6) : [...DEFAULT_LANGUAGES]
}

/** 探针失败时的简短原因：命令不存在、超时、或最后一行 Python 报错。 */
function describeProbeError(error) {
  if (!error) return ''
  if (error.code === 'ENOENT') return '命令不存在'
  if (error.code === 'ETIMEDOUT' || error.killed) return '探测超时'
  const stderr = typeof error.stderr === 'string' ? error.stderr.trim() : ''
  if (stderr) {
    const lines = stderr.split(/\r?\n/).filter(Boolean)
    return String(lines[lines.length - 1] || '').slice(0, 120)
  }
  return String(error.message || error).slice(0, 120)
}

/** 识别子进程失败时的原因：区分超时、输出超限与脚本报错，stderr 只取尾巴。 */
function describeRunError(error, timeoutMs, stderr) {
  if (error && error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return '输出超过 8MB 上限'
  if (error && error.code === 'ETIMEDOUT') return '超时 ' + timeoutMs + 'ms 后被终止'
  if (error && error.killed) return '超时 ' + timeoutMs + 'ms 后被终止'
  if (error && error.signal) return '进程被信号 ' + error.signal + ' 终止'
  if (error && error.code === 'ENOENT') return '找不到 Python 解释器'
  const text = typeof stderr === 'string' ? stderr.trim() : ''
  const detail = text ? '：' + text.slice(-300) : ''
  return String((error && error.message) || '子进程失败') + detail
}

/** 只认最后一行以 KB_OCR_RESULT + 空格开头的输出，前面的杂讯一律忽略。 */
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
 * 创建知识库 OCR 运行器
 * @param {object} [options] pythonPath / scriptPath / maxPages / dpi / timeoutMs / languages / logger
 * 识别方法成功时解析 native 脚本的协议结果；失败时返回 { ok: false, error }，
 * 让调用方可以区分“OCR 没跑成”与“OCR 跑了但没识别到文字”。
 * @returns {{ status: Function, available: Function, recognizeImage: Function, recognizePdf: Function }}
 */
function createOcrRunner(options = {}) {
  const timeout = Number.parseInt(options.timeoutMs, 10)
  const settings = {
    pythonPath: typeof options.pythonPath === 'string' ? options.pythonPath.trim() : '',
    scriptPath: typeof options.scriptPath === 'string' && options.scriptPath.trim()
      ? path.resolve(options.scriptPath.trim())
      : DEFAULT_SCRIPT,
    maxPages: clampInt(options.maxPages, DEFAULT_MAX_PAGES, 1, 20),
    dpi: clampInt(options.dpi, DEFAULT_DPI, 72, 400),
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? Math.min(timeout, 3600000) : 0,
    languages: normalizeLanguages(options.languages),
    logger: options.logger || null,
  }
  let cachedStatus = null
  let unavailableWarned = false

  function logInfo(message) {
    const logger = settings.logger
    if (!logger || typeof logger.info !== 'function') return
    try { logger.info(message) } catch { /* 日志自身失败不能影响识别 */ }
  }

  function logWarn(message) {
    const logger = settings.logger
    if (!logger || typeof logger.warn !== 'function') return
    try { logger.warn(message) } catch { /* 日志自身失败不能影响识别 */ }
  }

  /** 首次调用探测一次解释器并缓存：训练会大量识别，不能每张图都试一遍所有解释器。 */
  function probe(force) {
    if (cachedStatus && !force) return cachedStatus
    if (!fs.existsSync(settings.scriptPath)) {
      cachedStatus = { available: false, python: '', engine: '', reason: '找不到 OCR 脚本：' + settings.scriptPath }
      logWarn('知识库 OCR 不可用：' + cachedStatus.reason)
      return cachedStatus
    }
    const candidates = []
    const push = (candidate) => {
      if (typeof candidate !== 'string') return
      const value = candidate.trim()
      if (value && !candidates.includes(value)) candidates.push(value)
    }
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
        cachedStatus = { available: true, python: candidate, engine: ENGINE, reason: '' }
        logInfo('知识库 OCR 就绪：' + candidate)
        return cachedStatus
      } catch (error) {
        lastError = describeProbeError(error)
      }
    }
    cachedStatus = {
      available: false,
      python: '',
      engine: '',
      reason: '没有可 import Quartz/Vision 的 Python（已尝试 ' + candidates.join('、') + '）'
        + (lastError ? '；最后错误：' + lastError : '')
        + '；请安装 pyobjc-framework-Vision 与 pyobjc-framework-Quartz，或配置 pythonPath',
    }
    logWarn('知识库 OCR 不可用：' + cachedStatus.reason)
    return cachedStatus
  }

  function recognize(mode, absPath) {
    const target = typeof absPath === 'string' ? absPath.trim() : ''
    if (!target) {
      logWarn('知识库 OCR 跳过：路径为空')
      return Promise.resolve({ ok: false, error: 'OCR 跳过：路径为空' })
    }
    const status = probe()
    if (!status.available) {
      if (!unavailableWarned) {
        unavailableWarned = true
        logWarn('知识库 OCR 不可用，图片与扫描件将按无文本层处理：' + status.reason)
      }
      return Promise.resolve({ ok: false, error: 'OCR 不可用：' + status.reason })
    }
    if (!fs.existsSync(target)) {
      logWarn('知识库 OCR 跳过：文件不存在 ' + target)
      return Promise.resolve({ ok: false, error: 'OCR 跳过：文件不存在' })
    }
    const timeoutMs = settings.timeoutMs || (mode === 'pdf' ? DEFAULT_PDF_TIMEOUT : DEFAULT_IMAGE_TIMEOUT)
    const payload = {
      mode,
      path: target,
      maxPages: settings.maxPages,
      dpi: settings.dpi,
      languages: settings.languages,
    }
    return new Promise((resolve) => {
      execFile(status.python, [settings.scriptPath, JSON.stringify(payload)], {
        timeout: timeoutMs,
        maxBuffer: MAX_BUFFER,
        encoding: 'utf8',
        windowsHide: true,
      }, (error, stdout, stderr) => {
        if (error) {
          const reason = describeRunError(error, timeoutMs, stderr)
          logWarn('知识库 OCR 失败（' + mode + '）：' + reason)
          resolve({ ok: false, error: reason })
          return
        }
        const result = parseResult(stdout)
        if (!result) {
          const text = typeof stderr === 'string' ? stderr.trim() : ''
          logWarn('知识库 OCR 失败（' + mode + '）：解析不到 KB_OCR_RESULT 输出' + (text ? '；' + text.slice(-300) : ''))
          resolve({ ok: false, error: '解析不到 OCR 输出' + (text ? '：' + text.slice(-200) : '') })
          return
        }
        if (result.ok !== true) {
          const reason = String(result.error || '未知错误') + (result.hint ? '；' + result.hint : '')
          logWarn('知识库 OCR 失败（' + mode + '）：' + reason)
          resolve({ ok: false, error: reason })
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
    recognizeImage(absPath) {
      return recognize('image', absPath)
    },
    recognizePdf(absPath) {
      return recognize('pdf', absPath)
    },
  }
}

module.exports = { createOcrRunner }
