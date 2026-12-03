/**
 * 语音输入（fabbox-voice-input）客户端半部。
 *
 * 在输入框工具栏注册麦克风按钮，在输入框上方注册录音状态；录音经
 * MediaRecorder 编码后 POST 给本插件宿主半部，由本机 Whisper 转写，
 * 结果写入当前会话草稿。
 *
 * 只使用 Fabbox 暴露的 window.__FABBOX__.useApp 与插件槽位，不直接改宿主 DOM。
 */
window.__ModuleLoader__.load({
  id: 'fabbox-voice-input',
  factory: function (require) {
    var React = require('react')
    var h = React.createElement
    var useState = React.useState
    var useEffect = React.useEffect

    var BASE = '/voice/api'
    var MAX_RECORDING_MS = 60000

    /** 插件文案跟随宿主品牌；宿主尚未注入时回退默认名称。 */
    function productName() {
      try {
        return window.__FABBOX__.useApp.getState().settings.brand.name || 'Fabbox'
      } catch (error) {
        return 'Fabbox'
      }
    }

    var MAX_AUDIO_BYTES = 20 * 1024 * 1024

    var listeners = new Set()
    var snapshot = { phase: 'idle', elapsed: 0, message: '' }
    var mediaRecorder = null
    var mediaStream = null
    var chunks = []
    var ticker = null
    var startedAt = 0
    var cancelled = false
    var lastMime = ''
    var requestToken = 0
    var transcribeToken = 0
    var abortController = null
    var transcribeTicker = null
    var transcribeStartedAt = 0
    var engineModel = ''

    function emit(patch) {
      snapshot = Object.assign({}, snapshot, patch)
      listeners.forEach(function (listener) {
        try { listener(snapshot) } catch (error) { void error }
      })
    }

    function useVoiceState() {
      var pair = useState(snapshot)
      var state = pair[0]
      var setState = pair[1]
      useEffect(function () {
        var listener = function (next) { setState(next) }
        listeners.add(listener)
        setState(snapshot)
        return function () { listeners.delete(listener) }
      }, [])
      return state
    }

    function readApp() {
      var bridge = typeof window !== 'undefined' ? window.__FABBOX__ : null
      return bridge && bridge.useApp ? bridge.useApp : null
    }

    function toast(message, tone) {
      var app = readApp()
      var state = app ? app.getState() : null
      if (state && typeof state.toast === 'function') state.toast(message, tone || 'info')
    }

    function formatClock(ms) {
      var seconds = Math.max(0, Math.round(ms / 1000))
      var minutes = Math.floor(seconds / 60)
      return minutes > 0 ? minutes + ':' + String(seconds % 60).padStart(2, '0') : '0:' + String(seconds).padStart(2, '0')
    }

    function clearTicker() {
      if (ticker !== null) {
        window.clearInterval(ticker)
        ticker = null
      }
    }

    function clearTranscribeTicker() {
      if (transcribeTicker !== null) {
        window.clearInterval(transcribeTicker)
        transcribeTicker = null
      }
    }

    function startTranscribeTicker() {
      clearTranscribeTicker()
      transcribeStartedAt = Date.now()
      transcribeTicker = window.setInterval(function () {
        emit({ elapsed: Date.now() - transcribeStartedAt })
      }, 250)
    }

    function stopStream() {
      if (!mediaStream) return
      try {
        mediaStream.getTracks().forEach(function (track) { try { track.stop() } catch (error) { void error } })
      } catch (error) {
        void error
      }
      mediaStream = null
    }

    function teardownRecorder() {
      clearTicker()
      mediaRecorder = null
      chunks = []
      stopStream()
    }

    function pickMime() {
      if (typeof window.MediaRecorder === 'undefined' || typeof window.MediaRecorder.isTypeSupported !== 'function') return ''
      var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
      for (var index = 0; index < candidates.length; index += 1) {
        if (window.MediaRecorder.isTypeSupported(candidates[index])) return candidates[index]
      }
      return ''
    }

    function readBase64(blob) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader()
        reader.onerror = function () { reject(new Error('读取录音失败')) }
        reader.onload = function () {
          var result = String(reader.result || '')
          var comma = result.indexOf(',')
          resolve(comma >= 0 ? result.slice(comma + 1) : result)
        }
        reader.readAsDataURL(blob)
      })
    }

    function insertText(text) {
      var app = readApp()
      var state = app ? app.getState() : null
      if (!state || typeof state.seedComposer !== 'function') throw new Error('宿主没有提供输入框接口')
      var key = state.activeSessionId || '__new__'
      var drafts = state.composerDrafts && typeof state.composerDrafts === 'object' ? state.composerDrafts : {}
      var existing = typeof drafts[key] === 'string' ? drafts[key] : ''
      var next = existing.trim() ? existing.replace(/\s+$/, '') + ' ' + text : text
      state.seedComposer(next)
    }

    function transcribe(blob) {
      var token = ++transcribeToken
      if (blob.size > MAX_AUDIO_BYTES) {
        emit({ phase: 'idle', elapsed: 0 })
        toast('录音超过 20 MB，请缩短录音', 'danger')
        return
      }
      abortController = new AbortController()
      emit({ phase: 'transcribing', elapsed: 0 })
      startTranscribeTicker()
      readBase64(blob).then(function (audioBase64) {
        return fetch(BASE + '/transcribe', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ audioBase64: audioBase64, mime: blob.type || lastMime, durationMs: Date.now() - startedAt }),
          signal: abortController ? abortController.signal : undefined,
        })
      }).then(function (response) {
        return response.json().catch(function () { return null }).then(function (data) {
          if (!response.ok || !data || data.ok === false) {
            throw new Error(data && data.error ? data.error : '转写请求失败（HTTP ' + response.status + '）')
          }
          return data
        })
      }).then(function (data) {
        if (token !== transcribeToken) return
        clearTranscribeTicker()
        var text = String(data.text || '').trim()
        if (!text) throw new Error('没有识别到语音内容')
        insertText(text)
        emit({ phase: 'idle', elapsed: 0 })
        toast('已插入语音转写（' + String(data.model || engineModel || 'whisper') + '）', 'success')
      }).catch(function (error) {
        if (token !== transcribeToken) return
        clearTranscribeTicker()
        emit({ phase: 'idle', elapsed: 0 })
        if (error && (error.name === 'AbortError' || String(error.message || '').includes('aborted'))) return
        toast('语音转写失败：' + (error instanceof Error ? error.message : String(error)), 'danger')
      })
    }

    function finish() {
      if (snapshot.phase !== 'recording' || !mediaRecorder) return
      clearTicker()
      emit({ phase: 'transcribing', elapsed: 0 })
      try { mediaRecorder.stop() } catch (error) {
        void error
        teardownRecorder()
        emit({ phase: 'idle', elapsed: 0 })
      }
    }

    function cancel(silent) {
      if (snapshot.phase === 'idle') return
      cancelled = true
      requestToken += 1
      transcribeToken += 1
      if (abortController) {
        try { abortController.abort() } catch (error) { void error }
        abortController = null
      }
      clearTicker()
      clearTranscribeTicker()
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try { mediaRecorder.stop() } catch (error) { void error }
      }
      teardownRecorder()
      emit({ phase: 'idle', elapsed: 0 })
      if (!silent) toast('已取消录音', 'info')
    }

    function start() {
      if (snapshot.phase !== 'idle') return
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof window.MediaRecorder === 'undefined') {
        toast('当前环境不支持麦克风录音', 'danger')
        return
      }
      cancelled = false
      var token = ++requestToken
      emit({ phase: 'requesting', elapsed: 0 })
      fetch(BASE + '/status', { headers: { accept: 'application/json' } })
        .then(function (response) { return response.ok ? response.json() : null })
        .catch(function () { return null })
        .then(function (status) {
          if (token !== requestToken || cancelled) return null
          if (!status || status.available === false) {
            throw new Error(status && status.available === false ? '未找到 whisper CLI，请先安装或在插件配置里填写路径' : '语音宿主未就绪，仅桌面版可用')
          }
          engineModel = String(status.model || '')
          if (status.modelReady === false) toast('首次使用需要下载 ' + (status.model || 'Whisper') + ' 模型，可能需要几分钟', 'info')
          return navigator.mediaDevices.getUserMedia({ audio: true })
        })
        .then(function (stream) {
        if (!stream) return
        if (token !== requestToken || cancelled) {
          try { stream.getTracks().forEach(function (track) { track.stop() }) } catch (error) { void error }
          return
        }
        mediaStream = stream
        var mime = pickMime()
        lastMime = mime || 'audio/webm'
        mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
        chunks = []
        mediaRecorder.ondataavailable = function (event) {
          if (event.data && event.data.size > 0) chunks.push(event.data)
        }
        mediaRecorder.onstop = function () {
          var blob = new Blob(chunks, { type: lastMime })
          var wasCancelled = cancelled
          cancelled = false
          teardownRecorder()
          if (wasCancelled) return
          transcribe(blob)
        }
        mediaRecorder.onerror = function (event) {
          void event
          teardownRecorder()
          emit({ phase: 'idle', elapsed: 0 })
          toast('录音失败，请检查麦克风权限', 'danger')
        }
        mediaRecorder.start(250)
        startedAt = Date.now()
        emit({ phase: 'recording', elapsed: 0 })
        ticker = window.setInterval(function () {
          var elapsed = Date.now() - startedAt
          emit({ elapsed: elapsed })
          if (elapsed >= MAX_RECORDING_MS) finish()
        }, 200)
      }).catch(function (error) {
        stopStream()
        emit({ phase: 'idle', elapsed: 0 })
        var name = error && error.name ? String(error.name) : ''
        var message = name === 'NotAllowedError' ? '麦克风权限被拒绝，请在系统设置中允许 ' + productName() + ' 使用麦克风'
          : name === 'NotFoundError' ? '没有找到可用的麦克风'
            : '无法开始录音：' + (error instanceof Error ? error.message : String(error))
        toast(message, 'danger')
      })
    }

    function MicIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
      },
        h('rect', { x: 9, y: 2, width: 6, height: 12, rx: 3 }),
        h('path', { d: 'M5 10v1a7 7 0 0 0 14 0v-1' }),
        h('path', { d: 'M12 18v4' }),
        h('path', { d: 'M8 22h8' })
      )
    }

    function Spinner() {
      return h('span', { className: 'fvi-spinner', 'aria-hidden': 'true' })
    }

    function ToolbarButton() {
      var state = useVoiceState()
      var phase = state.phase
      var recording = phase === 'recording'
      var busy = phase === 'requesting' || phase === 'transcribing'
      var label = phase === 'recording' ? '结束录音并转写'
        : phase === 'transcribing' ? '正在转写…'
          : phase === 'requesting' ? '正在请求麦克风…'
            : '语音输入（本机 Whisper）'
      return h('button', {
        type: 'button',
        className: 'fvi-btn',
        'data-phase': phase,
        'aria-label': label,
        title: label,
        disabled: busy,
        onClick: function () {
          if (phase === 'idle') start()
          else if (phase === 'recording') finish()
        },
      }, busy ? h(Spinner, null) : h(MicIcon, null))
    }

    function VoiceOverlay() {
      var state = useVoiceState()
      if (state.phase === 'idle') return null
      var recording = state.phase === 'recording'
      return h('div', { className: 'fvi-pill', role: 'status', 'aria-live': 'polite' },
        recording ? h('span', { className: 'fvi-dot', 'aria-hidden': 'true' }) : h(Spinner, null),
        h('span', { className: 'fvi-label' }, recording ? '录音中 ' + formatClock(state.elapsed) : state.phase === 'requesting' ? '正在请求麦克风…' : '正在转写 ' + formatClock(state.elapsed)),
        recording ? h('span', { className: 'fvi-hint' }, '再次点击麦克风结束') : state.phase === 'transcribing' && state.elapsed > 15000 ? h('span', { className: 'fvi-hint' }, '首次使用可能较慢，可取消') : null,
        h('button', {
          type: 'button',
          className: 'fvi-action is-ghost',
          onClick: cancel,
        }, '取消'),
        recording ? h('button', {
          type: 'button',
          className: 'fvi-action is-primary',
          onClick: finish,
        }, '完成') : null
      )
    }

    var CSS = [
      '.fvi-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;border:0;background:transparent;color:var(--ink-3);cursor:pointer;transition:background 140ms ease,color 140ms ease;flex:0 0 auto}',
      '.fvi-btn:hover{background:var(--hover);color:var(--ink)}',
      '.fvi-btn:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}',
      '.fvi-btn[data-phase="recording"]{background:var(--danger-soft);color:var(--danger)}',
      '.fvi-btn[disabled]{opacity:.55;cursor:default}',
      '.fvi-spinner{display:inline-block;width:14px;height:14px;border-radius:50%;border:1.5px solid currentColor;border-right-color:transparent;animation:fvi-spin .7s linear infinite}',
      '.fvi-pill{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);z-index:45;display:flex;align-items:center;gap:8px;max-width:min(92%,560px);padding:6px 8px 6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);box-shadow:var(--shadow-lg);font-family:var(--font-sans);font-size:12px;color:var(--ink-2);white-space:nowrap}',
      '.fvi-dot{width:7px;height:7px;border-radius:50%;background:var(--danger);animation:fvi-pulse 1.1s ease-in-out infinite;flex:0 0 auto}',
      '.fvi-label{font-variant-numeric:tabular-nums;color:var(--ink);font-weight:500}',
      '.fvi-hint{color:var(--ink-4)}',
      '.fvi-action{height:24px;padding:0 10px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);font-size:12px;font-weight:500;cursor:pointer;flex:0 0 auto}',
      '.fvi-action:hover{background:var(--hover);color:var(--ink)}',
      '.fvi-action.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}',
      '.fvi-action.is-primary:hover{background:var(--accent-strong);color:var(--accent-ink)}',
      '.fvi-action.is-ghost{border-color:transparent;background:transparent;color:var(--ink-3)}',
      '.fvi-action:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}',
      '@keyframes fvi-spin{to{transform:rotate(360deg)}}',
      '@keyframes fvi-pulse{0%,100%{opacity:1}50%{opacity:.35}}',
      '@media (prefers-reduced-motion:reduce){.fvi-spinner,.fvi-dot{animation:none}}',
    ].join('')

    function injectStyle() {
      if (typeof document === 'undefined') return function () {}
      var style = document.createElement('style')
      style.setAttribute('data-fabbox-plugin', 'fabbox-voice-input')
      style.textContent = CSS
      document.head.appendChild(style)
      return function () { if (style.parentNode) style.parentNode.removeChild(style) }
    }

    return {
      apply: function (ctx) {
        var disposers = []
        var log = ctx && ctx.logger ? ctx.logger : { info: function () {}, warn: function () {} }
        disposers.push(injectStyle())
        disposers.push(ctx.slots.register({
          name: 'conversation.input.toolbar.item',
          id: 'voice-input-button',
          order: 20,
          label: '语音输入',
        }, ToolbarButton))
        disposers.push(ctx.slots.register({
          name: 'conversation.input.overlay',
          id: 'voice-input-status',
          order: 10,
          label: '语音输入状态',
        }, VoiceOverlay))
        log.info('语音输入已注册（本机 Whisper）')
        return function () {
          for (var index = disposers.length - 1; index >= 0; index -= 1) {
            try { disposers[index]() } catch (error) { log.warn('语音输入清理失败', error) }
          }
          cancel(true)
          listeners.clear()
        }
      },
    }
  },
})
