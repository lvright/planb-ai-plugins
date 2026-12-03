import React, { useCallback, useEffect, useRef, useState } from 'react'
import { STYLE } from './styles.js'
import { Icon, Button } from './ui.jsx'
import { kb, waitHost, resetHost } from './api.js'
import { ListView } from './views/list.jsx'
import { DetailView } from './views/detail.jsx'

const ID = 'fabbox-knowledge-base'

function DatabaseIcon({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5v13c0 1.66 3.58 3 8 3s8-1.34 8-3v-13" />
      <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
    </svg>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div className={'fkb-toast' + (toast.tone === 'error' ? ' is-error' : '')} role="status">
      <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={14} />
      <span>{toast.text}</span>
    </div>
  )
}

export function KnowledgeBase() {
  const [boot, setBoot] = useState('loading')
  const [state, setState] = useState(null)
  const [bootError, setBootError] = useState('')
  const [datasetId, setDatasetId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const notify = useCallback((text, tone = 'ok') => {
    setToast({ text, tone })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const data = await kb.state()
      setState(data)
      setBoot('ready')
      setBootError('')
    } catch (error) {
      setBoot('error')
      setBootError(error.message || '宿主半部没有响应')
    } finally {
      setLoading(false)
    }
  }, [])

  const start = useCallback(async () => {
    try {
      const data = await waitHost()
      setState(data)
      setBoot('ready')
      setBootError('')
    } catch (error) {
      setBoot('error')
      setBootError(error.message || '宿主半部没有响应')
    }
  }, [])

  useEffect(() => {
    start()
    return () => { if (toastTimer.current) clearTimeout(toastTimer.current) }
  }, [start])

  // 有库在训练时刷新卡片上的进度
  const anyIndexing = Boolean(state && state.datasets.some((item) => item.status && item.status.indexing))
  useEffect(() => {
    if (!anyIndexing || datasetId) return undefined
    const timer = setInterval(() => { refresh() }, 1200)
    return () => clearInterval(timer)
  }, [anyIndexing, datasetId, refresh])

  if (boot === 'loading') {
    return (
      <div className="fkb-root">
        <div className="fkb-loading">
          <Icon name="refresh" size={15} className="fkb-spin" />
          正在连接知识库宿主…
        </div>
      </div>
    )
  }

  if (boot === 'error') {
    return (
      <div className="fkb-root">
        <div className="fkb-scroll">
          <div className="fkb-page">
            <div className="fkb-chrome">
              <div className="fkb-chrome-main">
                <Icon name="database" size={15} />
                <span>本地索引</span>
                <span className="fkb-chrome-sep">·</span>
                <span className="fkb-chrome-note">宿主半部未连接</span>
              </div>
            </div>
            <div className="fkb-error">
              <Icon name="alert" size={15} />
              <span>宿主半部没有就绪：{bootError}。确认插件已在「设置 → 插件」里启用（全局作用域），必要时重启应用。</span>
            </div>
            <Button variant="primary" icon="refresh" onClick={() => {
              resetHost()
              setBoot('loading')
              start()
            }}>重试连接</Button>
          </div>
        </div>
      </div>
    )
  }

  const datasets = state ? state.datasets : []

  return (
    <div className="fkb-root">
      {datasetId ? (
        <DetailView
          key={datasetId}
          datasetId={datasetId}
          datasets={datasets}
          workspace={state.workspace}
          onBack={() => setDatasetId(null)}
          onNotify={notify}
          onRefreshList={refresh}
        />
      ) : (
        <ListView
          state={state}
          loading={loading}
          error={bootError}
          onOpen={(id) => setDatasetId(id)}
          onRefresh={refresh}
          onNotify={notify}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function injectStyle() {
  if (typeof document === 'undefined') return () => {}
  const existing = document.querySelector('style[data-fabbox-plugin-style="' + ID + '"]')
  if (existing) existing.remove()
  const style = document.createElement('style')
  style.setAttribute('data-fabbox-plugin', ID)
  style.setAttribute('data-fabbox-plugin-style', ID)
  style.textContent = STYLE
  document.head.appendChild(style)
  return () => { try { style.remove() } catch {} }
}

/** 把知识库名压成可输入的 ascii token；非 ascii 名字回退到 dataset id。 */
function safeToken(value) {
  return String(value || '').toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
}

/**
 * 用 Fabbox 的通用插件命令扩展点注册斜杠命令：
 *   /kb            打开知识库插件页面
 *   /kb-<安全名>    为每个知识库插入一条检索问答提示
 *
 * 老宿主没有 ctx.commands（feature-detect）时静默跳过，插件其余功能不受影响。
 * 命令归属本插件实例：apply 返回的 disposer 与宿主 context.dispose 都会把它们
 * 注销，禁用/卸载/换 scope 后 Composer 列表里不会再出现。
 */
function registerCommands(ctx, disposers) {
  const api = ctx && ctx.commands && typeof ctx.commands.register === 'function' ? ctx.commands : null
  if (!api) return
  let disposed = false
  const commandDisposers = []
  let datasetDisposers = []

  const disposeCommands = () => {
    for (const dispose of commandDisposers.splice(0)) {
      try { dispose() } catch {}
    }
  }
  const disposeDatasetCommands = () => {
    for (const dispose of datasetDisposers.splice(0)) {
      try { dispose() } catch {}
    }
  }
  // 卸载时先标记 disposed，异步刷新就不会在清理之后又注册命令。
  disposers.push(() => { disposed = true })
  disposers.push(disposeCommands)
  disposers.push(disposeDatasetCommands)

  const register = (definition, target) => {
    if (disposed) return null
    try {
      const dispose = api.register(definition)
      if (typeof dispose === 'function') target.push(dispose)
      return dispose
    } catch (error) {
      console.warn('[kb] 注册斜杠命令失败：' + definition.id, error)
      return null
    }
  }

  // /知识库 —— 不离开对话，直接插入知识库检索请求，由 Agent 调用 kb_* 工具检索。
  register({
    id: '知识库',
    label: '知识库检索',
    description: '在对话中检索知识库；不跳转页面',
    keywords: ['kb', 'knowledge', 'knowledgebase', 'rag', 'zhishiku', 'zsk', '知识库', '检索'],
    icon: 'database',
    run(helpers) {
      helpers.insertText('请使用知识库检索并回答：')
      helpers.toast('已插入知识库检索请求', 'info')
    },
  }, commandDisposers)

  const loadDatasetCommands = async () => {
    let state = null
    try {
      state = await waitHost()
    } catch {
      return
    }
    if (disposed) return
    const datasets = Array.isArray(state && state.datasets) ? state.datasets : []
    disposeDatasetCommands()
    const used = new Set(['知识库'])
    for (const dataset of datasets) {
      if (!dataset || !dataset.id) continue
      const name = String(dataset.name || dataset.id)
      const datasetId = String(dataset.id)
      const base = '知识库-' + (safeToken(name) || safeToken(datasetId) || 'dataset')
      let token = base
      let suffix = 2
      while (used.has(token)) token = base + '-' + suffix++
      used.add(token)
      register({
        id: token,
        label: '知识库：' + name,
        description: '在对话中检索「' + name + '」（id: ' + datasetId + '）',
        keywords: ['kb', 'knowledge', 'rag', 'zhishiku', 'dataset', datasetId, name],
        icon: 'database',
        run(helpers) {
          helpers.insertText('请使用知识库「' + name + '」（id: ' + datasetId + '）检索并回答：')
          helpers.toast('已插入知识库「' + name + '」的提问前缀', 'info')
        },
      }, datasetDisposers)
    }
  }
  void loadDatasetCommands()
}

export function apply(ctx) {
  const disposers = []
  const slot = ctx && ctx.slots
  if (slot && typeof slot.register === 'function') {
    disposers.push(slot.register({ name: 'sidebar.panellist', id: ID, order: 20, label: '知识库' }, DatabaseIcon))
    disposers.push(slot.register({ name: 'main', id: ID + '-page', key: ID, order: 20, label: '知识库' }, KnowledgeBase))
  }
  if (ctx && ctx.locale && typeof ctx.locale.register === 'function') {
    try {
      ctx.locale.register(ID, {
        zh: { label: '知识库', searchTest: '搜索测试', chatTest: '问答测试', importData: '数据导入', train: '开始训练' },
        en: { label: 'Knowledge Base', searchTest: 'Search test', chatTest: 'Chat test', importData: 'Import data', train: 'Train' },
      })
    } catch {}
  }
  // 通用斜杠命令扩展点（老宿主没有时静默跳过）
  try { registerCommands(ctx, disposers) } catch (error) { console.warn('[kb] 斜杠命令初始化失败', error) }
  // 样式立刻注入（不依赖宿主什么时候执行 effect），并把自己的清理函数挂到 dispose 上
  const removeStyle = injectStyle()
  disposers.push(removeStyle)
  if (ctx && typeof ctx.effect === 'function') {
    try { ctx.effect(() => removeStyle) } catch {}
  }

  return () => {
    for (const dispose of disposers) {
      try { if (typeof dispose === 'function') dispose() } catch {}
    }
  }
}

export default { apply }
