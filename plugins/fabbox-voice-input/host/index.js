/**
 * 语音输入（fabbox-voice-input）宿主半部。
 *
 * 客户端把录音以 base64 交给本机 Whisper CLI 转写；模型默认放在
 * <FABBOX_HOME>/models/whisper，首次使用时由 whisper 自行下载。
 * 这里只做本地文件与子进程，不访问网络（模型下载由 whisper 进程完成）。
 */
const fs = require('node:fs')
const fsp = fs.promises
const os = require('node:os')
const path = require('node:path')
const { spawn, spawnSync } = require('node:child_process')

const ROUTE_PREFIX = '/voice/api'
const MAX_AUDIO_BYTES = 25 * 1024 * 1024
const MAX_STDERR = 8192
const DEFAULT_MODEL = 'small'
const DEFAULT_LANGUAGE = 'zh'
const DEFAULT_TIMEOUT_SECONDS = 300
const WHISPER_CANDIDATES = ['/opt/homebrew/bin/whisper', '/usr/local/bin/whisper']
const AUDIO_EXTENSIONS = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aiff': 'aiff',
}
const INITIAL_PROMPT = '以下是制造业工程师的口述，包含 BOM、DFM、图纸、孔距、折弯半径、压铆、表处等术语。'
const WORKER_SCRIPT = path.join(__dirname, 'worker.py')

let workerProcess = null
let workerSequence = 0
let workerDisabledUntil = 0
const pythonProbeCache = new Map()

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function homeDir() {
  return process.env.FABBOX_HOME || process.env.FABBOX_USER_DATA || path.join(os.homedir(), '.fabbox-dsh')
}

function normalizeModel(value) {
  const model = typeof value === 'string' ? value.trim() : ''
  return /^[a-z0-9._-]+$/i.test(model) ? model : DEFAULT_MODEL
}

function normalizeLanguage(value) {
  const language = typeof value === 'string' ? value.trim() : ''
  if (!language || language.toLowerCase() === 'auto') return ''
  return /^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(language) ? language : DEFAULT_LANGUAGE
}

function resolveModelDir(config) {
  const configured = config && typeof config.modelDir === 'string' ? config.modelDir.trim() : ''
  if (configured) return path.resolve(configured.replace(/^~(?=$|\/)/, os.homedir()))
  return path.join(homeDir(), 'models', 'whisper')
}

function resolveWhisper(config) {
  const configured = config && typeof config.whisperPath === 'string' ? config.whisperPath.trim() : ''
  const candidates = configured ? [configured, ...WHISPER_CANDIDATES] : WHISPER_CANDIDATES
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate
    } catch {
      // 路径不可读时继续探测下一个候选。
    }
  }
  const pathValue = process.env.PATH || ''
  for (const dir of pathValue.split(path.delimiter)) {
    if (!dir) continue
    const candidate = path.join(dir, process.platform === 'win32' ? 'whisper.exe' : 'whisper')
    try {
      if (fs.existsSync(candidate)) return candidate
    } catch {
      // 忽略不可读目录。
    }
  }
  return ''
}

function timeoutOf(config) {
  const raw = Number(config && config.timeoutSeconds)
  if (!Number.isFinite(raw)) return DEFAULT_TIMEOUT_SECONDS * 1000
  return Math.max(30, Math.min(900, Math.round(raw))) * 1000
}

function childEnv() {
  const env = {}
  for (const key of ['PATH', 'HOME', 'LANG', 'TMPDIR', 'PYTHONIOENCODING', 'XDG_CACHE_HOME', 'SSL_CERT_FILE', 'SSL_CERT_DIR']) {
    const value = process.env[key]
    if (typeof value === 'string' && value) env[key] = value
  }
  // GUI 进程的 PATH 往往缺少 Homebrew 目录；whisper 需要用它找到 ffmpeg。
  const pathParts = String(env.PATH || '').split(path.delimiter).filter(Boolean)
  for (const extra of ['/opt/homebrew/bin', '/usr/local/bin']) {
    if (!pathParts.includes(extra)) pathParts.push(extra)
  }
  env.PATH = pathParts.join(path.delimiter)
  env.PYTHONIOENCODING = env.PYTHONIOENCODING || 'utf-8'
  return env
}

function pythonHasWhisper(candidate) {
  if (pythonProbeCache.has(candidate)) return pythonProbeCache.get(candidate)
  let ok = false
  try {
    const result = spawnSync(candidate, ['-c', 'import whisper'], {
      timeout: 8000,
      env: childEnv(),
      stdio: 'ignore',
    })
    ok = result.status === 0
  } catch {
    ok = false
  }
  pythonProbeCache.set(candidate, ok)
  return ok
}

function resolvePython(config) {
  const configured = config && typeof config.pythonPath === 'string' ? config.pythonPath.trim() : ''
  const candidates = []
  if (configured) candidates.push(configured.replace(/^~(?=$|\/)/, os.homedir()))
  const whisper = resolveWhisper(config)
  if (whisper) {
    try {
      const first = fs.readFileSync(whisper, 'utf8').split('\n')[0].trim()
      if (first.startsWith('#!')) {
        const candidate = first.slice(2).trim().split(/\s+/)[0]
        if (candidate) candidates.push(candidate)
      }
    } catch {
      // 无法读取 wrap 脚本时继续探测常见解释器。
    }
  }
  candidates.push('/opt/homebrew/bin/python3', '/usr/local/bin/python3', 'python3', 'python')
  for (const candidate of candidates) {
    if (!candidate) continue
    if (candidate !== 'python3' && candidate !== 'python' && !fs.existsSync(candidate)) continue
    if (pythonHasWhisper(candidate)) return candidate
  }
  return ''
}

function modelFileOf(config) {
  return path.join(resolveModelDir(config), normalizeModel(config && config.model) + '.pt')
}

function workerRequestOptions(config) {
  return {
    model: normalizeModel(config && config.model),
    modelDir: resolveModelDir(config),
    language: normalizeLanguage(config && config.language) || '',
    prompt: INITIAL_PROMPT,
  }
}

function stopWorker() {
  const current = workerProcess
  workerProcess = null
  if (!current) return
  for (const pending of current.pending.values()) {
    clearTimeout(pending.timer)
    pending.reject(new Error('Whisper worker 已停止'))
  }
  current.pending.clear()
  current.stopping = true
  try { current.child.kill('SIGKILL') } catch { /* 进程可能已经退出 */ }
}

function failWorker(state, error, logger) {
  if (workerProcess === state) workerProcess = null
  for (const pending of state.pending.values()) {
    clearTimeout(pending.timer)
    pending.reject(error)
  }
  state.pending.clear()
  if (state.stderr) logger.warn('Whisper worker 输出', { tail: state.stderr.slice(-600) })
}

function handleWorkerLine(state, line, logger) {
  let data
  try {
    data = JSON.parse(line)
  } catch {
    return
  }
  if (data && data.type === 'ready') {
    state.ready = true
    logger.info('Whisper 模型已预加载', { model: data.model, ms: Date.now() - state.startedAt })
    return
  }
  const pending = data && data.id ? state.pending.get(data.id) : null
  if (!pending) return
  state.pending.delete(data.id)
  clearTimeout(pending.timer)
  if (data.ok) pending.resolve(data)
  else pending.reject(new Error(data.error || 'Whisper worker 转写失败'))
}

function startWorker(config, logger) {
  if (workerProcess) return workerProcess
  if (Date.now() < workerDisabledUntil) return null
  const python = resolvePython(config)
  if (!python) return null
  let child
  try {
    child = spawn(python, [WORKER_SCRIPT], {
      cwd: __dirname,
      env: childEnv(),
      stdio: ['pipe', 'pipe', 'pipe'],
    })
  } catch (error) {
    logger.warn('无法启动 Whisper worker', { error: messageOf(error) })
    return null
  }
  const state = {
    child,
    buffer: '',
    stderr: '',
    pending: new Map(),
    ready: false,
    startedAt: Date.now(),
    warmSent: false,
  }
  workerProcess = state
  child.stdout.on('data', (chunk) => {
    state.buffer += String(chunk)
    let index = state.buffer.indexOf('\n')
    while (index >= 0) {
      const line = state.buffer.slice(0, index).trim()
      state.buffer = state.buffer.slice(index + 1)
      if (line) handleWorkerLine(state, line, logger)
      index = state.buffer.indexOf('\n')
    }
  })
  child.stderr.on('data', (chunk) => {
    state.stderr = (state.stderr + String(chunk)).slice(-MAX_STDERR)
  })
  child.on('error', (error) => failWorker(state, new Error('Whisper worker 启动失败：' + messageOf(error)), logger))
  child.on('exit', (code) => {
    if (state.stopping) return
    if (code !== 0) {
      // 解释器缺少 whisper 模块或 worker 崩溃：一分钟内直接用 CLI，避免每次重试。
      workerDisabledUntil = Date.now() + 60000
      logger.warn('Whisper worker 退出', { code })
    }
    failWorker(state, new Error('Whisper worker 已退出（' + code + '）'), logger)
  })
  return state
}

function warmWorker(config, logger) {
  if (config && config.prewarm === false) return
  if (!fs.existsSync(modelFileOf(config))) return
  const state = startWorker(config, logger)
  if (!state || state.warmSent) return
  state.warmSent = true
  const request = Object.assign({ type: 'warmup' }, workerRequestOptions(config))
  try {
    state.child.stdin.write(JSON.stringify(request) + '\n')
  } catch (error) {
    logger.warn('Whisper 预加载写入失败', { error: messageOf(error) })
  }
}

function requestWorker(audioPath, config, logger) {
  const state = workerProcess || startWorker(config, logger)
  if (!state) return null
  const id = 'voice-' + (++workerSequence)
  const options = workerRequestOptions(config)
  const timeoutMs = timeoutOf(config)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      state.pending.delete(id)
      reject(new Error('Whisper 转写超时（' + Math.round(timeoutMs / 1000) + ' 秒），首次使用请先让模型下载完成'))
    }, timeoutMs)
    state.pending.set(id, { resolve, reject, timer })
    try {
      state.child.stdin.write(JSON.stringify(Object.assign({ id: id, audio: audioPath }, options)) + '\n')
    } catch (error) {
      clearTimeout(timer)
      state.pending.delete(id)
      reject(new Error('无法写入 Whisper worker：' + messageOf(error)))
    }
  })
}

function runWhisper(binary, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    let child
    try {
      child = spawn(binary, args, { cwd: os.tmpdir(), env: childEnv(), stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      reject(error)
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const fail = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    }
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch { /* 进程可能已退出 */ }
      fail(new Error('Whisper 转写超时（' + Math.round(timeoutMs / 1000) + ' 秒），首次使用请先让模型下载完成'))
    }, timeoutMs)
    child.stdout.on('data', (chunk) => { stdout += String(chunk) })
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
      if (stderr.length > MAX_STDERR) stderr = stderr.slice(-MAX_STDERR)
    })
    child.on('error', (error) => fail(new Error('无法启动 Whisper：' + messageOf(error))))
    // 以进程退出为准：torch/ffmpeg 可能留下继承 stderr 的子进程，等 close 会凭空多等几十秒。
    child.on('exit', (code) => {
      finish({ code, stdout, stderr })
      try { child.stdout.destroy() } catch { /* 管道可能已关闭 */ }
      try { child.stderr.destroy() } catch { /* 管道可能已关闭 */ }
    })
    child.on('close', (code) => finish({ code, stdout, stderr }))
  })
}

/**
 * 把一段录音转成文字；audioBase64 是不带 data: 前缀的 base64。
 */
async function transcribeAudio(input, config, logger) {
  const payload = input && typeof input === 'object' ? input : {}
  const encoded = typeof payload.audioBase64 === 'string' ? payload.audioBase64 : ''
  const audio = Buffer.from(encoded, 'base64')
  if (!audio.length) throw new Error('没有收到录音数据')
  if (audio.length > MAX_AUDIO_BYTES) throw new Error('录音数据超过 25 MB')
  const mime = typeof payload.mime === 'string' ? payload.mime.split(';')[0].trim().toLowerCase() : ''
  const ext = AUDIO_EXTENSIONS[mime] || 'webm'
  const binary = resolveWhisper(config)
  const python = resolvePython(config)
  if (!binary && !python) throw new Error('未找到 whisper CLI，请安装 openai-whisper 或在插件配置里填写路径')
  const log = logger || { info() {}, warn() {}, error() {} }
  const model = normalizeModel(config && config.model)
  const language = normalizeLanguage(config && config.language)
  const modelDir = resolveModelDir(config)
  await fsp.mkdir(modelDir, { recursive: true })
  const work = await fsp.mkdtemp(path.join(os.tmpdir(), 'fabbox-voice-'))
  try {
    const inputPath = path.join(work, 'input.' + ext)
    const outDir = path.join(work, 'out')
    await fsp.mkdir(outDir, { recursive: true })
    await fsp.writeFile(inputPath, audio)
    if (python) {
      try {
        const data = await requestWorker(inputPath, config, log)
        if (data) {
          const workerText = String(data.text || '').replace(/\s+/g, ' ').trim()
          if (!workerText) throw new Error('没有识别到语音内容')
          return { text: workerText, model, language: language || 'auto', whisper: 'worker', modelDir, engine: 'worker' }
        }
      } catch (error) {
        const detail = messageOf(error)
        if (detail.includes('超时') || !binary) throw error
        log.warn('Whisper worker 失败，回退命令行', { error: detail })
      }
    }
    if (!binary) throw new Error('未找到 whisper CLI，且 worker 不可用')
    const args = [
      inputPath,
      '--model', model,
      '--model_dir', modelDir,
      '--output_format', 'txt',
      '--output_dir', outDir,
      '--fp16', 'False',
      '--verbose', 'False',
      '--initial_prompt', INITIAL_PROMPT,
    ]
    if (language) args.push('--language', language)
    const result = await runWhisper(binary, args, timeoutOf(config))
    if (result.code !== 0) {
      const detail = result.stderr.trim().split('\n').slice(-4).join('；')
      throw new Error('Whisper 转写失败' + (detail ? '：' + detail : ''))
    }
    const text = (await fsp.readFile(path.join(outDir, 'input.txt'), 'utf8')).replace(/\s+/g, ' ').trim()
    if (!text) throw new Error('没有识别到语音内容')
    return { text, model, language: language || 'auto', whisper: binary, modelDir, engine: 'cli' }
  } finally {
    await fsp.rm(work, { recursive: true, force: true }).catch(() => undefined)
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_AUDIO_BYTES * 1.4) {
        reject(new Error('请求体超过限制'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new Error('请求体不是合法 JSON'))
      }
    })
    req.on('error', reject)
  })
}

function voiceStatus(config) {
  const binary = resolveWhisper(config)
  const python = resolvePython(config)
  const modelDir = resolveModelDir(config)
  const model = normalizeModel(config && config.model)
  return {
    ok: true,
    whisper: binary,
    python,
    available: Boolean(binary || python),
    worker: Boolean(workerProcess),
    engine: workerProcess ? 'worker' : python ? 'worker-idle' : 'cli',
    model,
    modelDir,
    modelReady: Boolean(binary || python) && fs.existsSync(path.join(modelDir, model + '.pt')),
    language: normalizeLanguage(config && config.language) || 'auto',
  }
}

function injectBootScript(html) {
  const script = '<script src="' + ROUTE_PREFIX + '/ping.js"></script>'
  const text = String(html)
  return text.includes(ROUTE_PREFIX + '/ping.js') ? text : text.includes('</body>') ? text.replace('</body>', script + '</body>') : text + script
}

function apply(ctx) {
  const config = ctx && ctx.config && typeof ctx.config === 'object' ? ctx.config : {}
  const logger = ctx && ctx.logger && typeof ctx.logger.info === 'function' ? ctx.logger : { info() {}, warn() {}, error() {} }
  const disposers = []
  if (ctx && ctx.webServer && typeof ctx.webServer.register === 'function') {
    disposers.push(ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PREFIX + '/ping.js',
      handler: (_req, res) => {
        res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' })
        res.end('window.__FABBOX_VOICE_BOOT__=Date.now();')
      },
    }))
    disposers.push(ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PREFIX + '/status',
      handler: (_req, res) => {
        try {
          sendJson(res, 200, voiceStatus(config))
        } catch (error) {
          sendJson(res, 500, { ok: false, error: messageOf(error) })
        }
      },
    }))
    disposers.push(ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PREFIX + '/transcribe',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: '只支持 POST' })
          return
        }
        try {
          const startedAt = Date.now()
          const body = await readJsonBody(req)
          const result = await transcribeAudio(body, config, logger)
          if (ctx.audit) ctx.audit('voice.transcribe', { model: result.model, language: result.language, chars: result.text.length })
          logger.info('语音转写完成', { model: result.model, chars: result.text.length, ms: Date.now() - startedAt })
          sendJson(res, 200, { ok: true, ...result })
        } catch (error) {
          logger.warn('语音转写失败', { error: messageOf(error) })
          sendJson(res, 400, { ok: false, error: messageOf(error) })
        }
      },
    }))
    if (typeof ctx.webServer.tapIndex === 'function') {
      disposers.push(ctx.webServer.tapIndex(injectBootScript))
    }
  }
  // 模型已存在时在后台预加载，第一次录音就能走热模型；没有模型则跳过，避免擅自下载。
  if (config.prewarm !== false && fs.existsSync(modelFileOf(config))) {
    const warmTimer = setTimeout(() => {
      try { warmWorker(config, logger) } catch (error) { logger.warn('Whisper 预加载失败', { error: messageOf(error) }) }
    }, 1500)
    if (typeof warmTimer.unref === 'function') warmTimer.unref()
    disposers.push(() => clearTimeout(warmTimer))
  }
  disposers.push(stopWorker)
  return () => {
    for (let index = disposers.length - 1; index >= 0; index -= 1) {
      try { disposers[index]() } catch { /* 卸载失败不影响其余清理 */ }
    }
  }
}

module.exports = { apply, transcribeAudio, resolveWhisper, resolvePython, resolveModelDir, voiceStatus, warmWorker, stopWorker }
module.exports.default = { apply }
