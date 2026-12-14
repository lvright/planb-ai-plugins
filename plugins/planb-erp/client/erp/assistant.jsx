/**
 * AI 助手宿主会话入口。
 *
 * 点击 ERP 助手按钮后切到 PlanB 原生对话窗口，使用宿主 session 列表与消息存储，不在插件内渲染聊天面板。
 * 优先复用当前工作区最近的插件会话，没有则按插件配置创建；标题、预设来自 /assistant/config，
 * 业务工具 erp_query / erp_manage 仍由宿主按当前登录角色权限校验。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useErp } from './hooks.js'
import { Badge, Button, EmptyState, IconButton, LoadingBlock } from './ui.jsx'
import { Icon } from './icons.jsx'
import { roleLabel } from './format.js'

const DEFAULT_CONFIG = {
  title: 'AI MOM 智能助手',
  subtitle: '面向当前账套的对话任务',
  preset: 'standard',
  newSessionTitle: 'AI MOM 数据任务',
  welcome: '用自然语言查询 ERP 数据、生成单据或推进业务。',
  suggestions: [],
  permissionHint: '操作受当前登录角色权限限制。',
}

function bridgeOf() {
  if (typeof window === 'undefined') return null
  const bridge = window.__PLANB__
  if (!bridge || typeof bridge.useApp !== 'function' || !bridge.host) return null
  return bridge
}

function messageText(message) {
  if (!message) return ''
  if (message.role === 'user') return String(message.text || '')
  const steps = Array.isArray(message.steps) ? message.steps : []
  return steps
    .filter((step) => step && step.kind === 'text' && step.text)
    .map((step) => String(step.text))
    .join('\n')
    .trim()
}

function toolNames(message) {
  const steps = Array.isArray(message && message.steps) ? message.steps : []
  return steps.filter((step) => step && step.kind === 'tool').map((step) => step.title || step.name || '工具')
}

function timeLabel(value) {
  if (!value) return ''
  const d = new Date(Number(value) || value)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前'
  return (d.getMonth() + 1) + '-' + String(d.getDate()).padStart(2, '0')
}

function mergeSession(list, session) {
  if (!session) return list
  const summary = {
    id: session.id,
    title: session.title || '未命名任务',
    updatedAt: session.updatedAt || Date.now(),
    createdAt: session.createdAt || Date.now(),
    messageCount: Array.isArray(session.messages) ? session.messages.length : 0,
    status: session.status,
  }
  return [summary, ...list.filter((item) => item.id !== session.id)]
}

function AssistantWorkspace(props) {
  const { bridge, onClose } = props
  const { currentUser, role } = useErp()
  const configQuery = useQuery('/assistant/config')
  const config = { ...DEFAULT_CONFIG, ...(configQuery.data || {}) }
  const suggestions = Array.isArray(config.suggestions) ? config.suggestions : []
  const appSessions = bridge.useApp((state) => state.sessions)
  const activeSessionId = bridge.useApp((state) => state.activeSessionId)
  const [sessions, setSessions] = useState([])
  const [sessionId, setSessionId] = useState('')
  const [current, setCurrent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [sending, setSending] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const pollRef = useRef(null)

  const loadSessions = async () => {
    try {
      const state = bridge.useApp.getState()
      const list = await bridge.host.listSessions(state.activeWorkspaceId || undefined)
      const next = (Array.isArray(list) ? list : []).filter((item) => !item.agentRole || item.agentRole === 'main')
      setSessions(next)
      return next
    } catch (err) {
      setListError(err && err.message ? err.message : '无法读取对话任务')
      return []
    }
  }

  const openSession = async (id) => {
    if (!id) return
    setSessionId(id)
    setError('')
    try {
      const detail = await bridge.host.getSession(id)
      setCurrent(detail)
      setSessions((prev) => mergeSession(prev, detail))
      setRunning(detail && detail.status === 'running')
    } catch (err) {
      setError(err && err.message ? err.message : '无法打开对话')
    }
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    loadSessions().then((list) => {
      if (!alive) return
      const initial = activeSessionId && (list.some((item) => item.id === activeSessionId) || activeSessionId) ? activeSessionId : (list[0] && list[0].id)
      if (initial) void openSession(initial)
      else { setCurrent(null); setSessionId('') }
    }).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false; if (pollRef.current) clearInterval(pollRef.current) }
    // 首次打开读取一次；activeSessionId 变化跟随当前会话
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!activeSessionId) return
    const found = sessions.find((item) => item.id === activeSessionId)
    if (found && activeSessionId !== sessionId) void openSession(activeSessionId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId])

  useEffect(() => {
    if (!appSessions) return
    setSessions((prev) => {
      const main = appSessions.filter((item) => !item.agentRole || item.agentRole === 'main')
      if (!prev.length) return main
      const map = new Map(main.map((item) => [item.id, item]))
      for (const item of prev) if (!map.has(item.id)) map.set(item.id, item)
      return Array.from(map.values()).sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
    })
  }, [appSessions])

  useEffect(() => {
    if (!running || !sessionId) return undefined
    pollRef.current = setInterval(async () => {
      try {
        const detail = await bridge.host.getSession(sessionId)
        setCurrent(detail)
        if (!detail || detail.status !== 'running') {
          setRunning(false)
          clearInterval(pollRef.current)
          pollRef.current = null
          void loadSessions()
        }
      } catch (err) {
        setRunning(false)
        clearInterval(pollRef.current)
        pollRef.current = null
      }
    }, 900)
    return () => { if (pollRef.current) clearInterval(pollRef.current); pollRef.current = null }
  }, [running, sessionId])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [current && current.messages && current.messages.length, running])

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus()
  }, [])

  const createTask = async () => {
    setError('')
    try {
      const state = bridge.useApp.getState()
      const created = await bridge.host.createSession({
        workspaceId: state.activeWorkspaceId || undefined,
        title: config.newSessionTitle,
        presetId: config.preset,
        model: state.model,
        reasoning: state.reasoning,
      })
      setCurrent(created)
      setSessionId(created.id)
      setSessions((prev) => mergeSession(prev, created))
      setText('')
      setTimeout(() => { if (inputRef.current) inputRef.current.focus() }, 40)
      return created
    } catch (err) {
      setError(err && err.message ? err.message : '新建对话任务失败')
      return null
    }
  }

  const send = async (value) => {
    const content = String(value === undefined ? text : value).trim()
    if (!content || sending || running) return
    setSending(true)
    setError('')
    try {
      let target = current
      let id = sessionId
      if (!target || !id) {
        target = await createTask()
        id = target && target.id
        if (!target || !id) return
      }
      const state = bridge.useApp.getState()
      await bridge.host.send({
        sessionId: id,
        text: content,
        attachments: [],
        model: state.model,
        reasoning: state.reasoning,
        permission: state.permission,
        presetId: config.preset,
        ptcMode: state.ptcMode,
      })
      setText('')
      setRunning(true)
      const detail = await bridge.host.getSession(id)
      setCurrent(detail)
      if (!detail || detail.status !== 'running') { setRunning(false); void loadSessions() }
    } catch (err) {
      setError(err && err.message ? err.message : '发送失败')
      setRunning(false)
    } finally {
      setSending(false)
    }
  }

  const openFull = async () => {
    if (!sessionId) { await createTask(); return }
    try {
      await bridge.useApp.getState().selectSession(sessionId)
      if (onClose) onClose()
    } catch (err) {
      setError(err && err.message ? err.message : '无法打开完整对话')
    }
  }

  const messages = useMemo(() => {
    const list = current && Array.isArray(current.messages) ? current.messages : []
    return list.filter((message) => message && !message.hidden && (message.role === 'user' || message.role === 'assistant')).slice(-40)
  }, [current])

  const busy = sending || running
  return (
    <div className="erp-ai-panel" role="dialog" aria-modal="false" aria-label="AI 助手对话任务">
      <aside className="erp-ai-tasks">
        <div className="erp-ai-tasks-head">
          <div>
            <b>对话任务</b>
            <span>与左侧会话同一套</span>
          </div>
          <IconButton icon="x" label="收起 AI 助手" onClick={onClose} />
        </div>
        <Button size="sm" variant="primary" icon="plus" onClick={createTask} className="erp-ai-new">{config.newSessionTitle}</Button>
        <div className="erp-ai-task-list">
          {loading ? <div className="erp-ai-task-loading"><span className="erp-spinner" />读取任务…</div> : null}
          {listError ? <div className="erp-small erp-muted" style={{ padding: 8 }}>{listError}</div> : null}
          {!loading && !sessions.length ? <div className="erp-ai-task-empty">还没有对话任务，点击上方新建。</div> : null}
          {sessions.map((item) => (
            <button
              key={item.id}
              type="button"
              className={'erp-ai-task' + (item.id === sessionId ? ' is-active' : '')}
              onClick={() => openSession(item.id)}
              title={item.title}
            >
              <span className="erp-ai-task-icon"><Icon name="message" size={12} /></span>
              <span className="erp-ai-task-main">
                <b>{item.title || '未命名任务'}</b>
                <span>{timeLabel(item.updatedAt)}{item.status === 'running' ? ' · 运行中' : ''}</span>
              </span>
              {item.id === sessionId ? <span className="erp-ai-task-dot" /> : null}
            </button>
          ))}
        </div>
        <div className="erp-ai-tasks-foot">
          <span><Icon name="user" size={11} /> {(currentUser && (currentUser.display_name || currentUser.username)) || '当前用户'} · {roleLabel(role)}</span>
          <span title={config.permissionHint}><Icon name="lock" size={11} /> 按权限执行</span>
        </div>
      </aside>

      <section className="erp-ai-chat">
        <header className="erp-ai-chat-head">
          <div className="erp-ai-chat-title">
            <span className="erp-ai-mark"><Icon name="sparkles" size={15} /></span>
            <div>
              <b>{config.title}</b>
              <span>{current ? (current.title || config.subtitle) : config.subtitle}</span>
            </div>
          </div>
          <div className="erp-ai-chat-actions">
            <Badge tone={running ? 'amber' : 'neutral'}>{running ? '运行中' : (current ? '已连接' : '新任务')}</Badge>
            <button type="button" className="erp-ai-full-link" onClick={openFull} title="在完整对话页打开当前任务"><Icon name="external-link" size={12} />完整对话</button>
          </div>
        </header>

        <div className="erp-ai-body" ref={listRef}>
          {error ? <div className="erp-warning-box is-danger"><Icon name="alert-circle" size={14} /><span>{error}</span></div> : null}
          {!messages.length ? (
            <div className="erp-ai-welcome">
              <span className="erp-ai-mark is-large"><Icon name="sparkles" size={22} /></span>
              <b>{config.newSessionTitle}</b>
              <p>{config.welcome}</p>
              {suggestions.length ? (
                <div className="erp-ai-suggestions">
                  {suggestions.map((item) => (
                    <button key={item} type="button" disabled={busy} onClick={() => send(item)}>
                      <Icon name="arrow-right" size={12} /><span>{item}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="erp-ai-permission"><Icon name="shield" size={12} />{config.permissionHint}</div>
            </div>
          ) : messages.map((message) => {
            const content = messageText(message)
            const tools = toolNames(message)
            const streaming = message.role === 'assistant' && message.state === 'streaming'
            return (
              <div key={message.id} className={'erp-ai-msg is-' + message.role}>
                <div className="erp-ai-msg-head">
                  <span>{message.role === 'user' ? '你' : 'AI 助手'}</span>
                  {message.role === 'assistant' && tools.length ? <span className="erp-ai-tools"><Icon name="command" size={10} />{tools.length} 个工具</span> : null}
                </div>
                {content ? <div className="erp-ai-text">{content}</div> : streaming ? <div className="erp-ai-typing"><i /><i /><i /></div> : null}
              </div>
            )
          })}
        </div>

        <div className="erp-ai-compose">
          <textarea
            ref={inputRef}
            rows={2}
            value={text}
            placeholder="问经营数据，或让助手创建/推进单据…"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() }
            }}
          />
          <div className="erp-ai-compose-foot">
            <span>Enter 发送 · Shift+Enter 换行 · 工具调用受当前角色权限限制</span>
            <Button size="sm" variant="primary" icon="send" busy={sending} disabled={running || !text.trim()} onClick={() => send()}>发送</Button>
          </div>
        </div>
      </section>
    </div>
  )
}

export function AssistantPanel(props) {
  const { open, onClose } = props || {}
  const bridge = bridgeOf()
  if (!open) return null
  return (
    <div className="erp-ai-layer" role="presentation">
      <div className="erp-ai-mask" onClick={onClose} />
      {bridge ? <AssistantWorkspace bridge={bridge} onClose={onClose} /> : (
        <div className="erp-ai-panel">
          <div className="erp-ai-unavailable">
            <EmptyState icon="message" title="当前环境没有 PlanB 会话" description="AI 助手需要运行在 PlanB 桌面应用中；浏览器预览只展示界面。" />
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * 在 PlanB 原生对话窗口中打开 AI 助手会话，而不是在插件内嵌聊天面板。
 * 复用宿主 session API：优先打开当前工作区最近的插件会话，没有则新建。
 */
export async function openHostAssistantChat(configInput) {
  const bridge = bridgeOf()
  if (!bridge) {
    return { ok: false, reason: '当前不是 PlanB 桌面运行环境，无法打开宿主 AI 对话。' }
  }
  const config = { ...DEFAULT_CONFIG, ...(configInput || {}) }
  try {
    window.dispatchEvent(new CustomEvent('planb:plugin-chat', {
      detail: {
        pluginId: 'planb-erp',
        title: String(config.newSessionTitle || DEFAULT_CONFIG.newSessionTitle),
        paneTitle: 'AI MOM 助手',
        headerHeight: 48,
        presetId: config.preset || undefined,
      },
    }))
    return { ok: true, opened: true }
  } catch (error) {
    return { ok: false, reason: error && error.message ? error.message : '打开宿主 AI 对话失败。' }
  }
}
