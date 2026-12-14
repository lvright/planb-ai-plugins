import React, { useEffect, useRef, useState } from 'react'
import { Icon, Button, Tag, highlight, renderAnswer } from '../ui.jsx'
import { kb } from '../api.js'

function CitationList({ message, onOpenFile }) {
  const [open, setOpen] = useState(false)
  const citations = message.citations || []
  // 只有“模型不可用/报错”时才默认摊开引用，正常回答保持折叠
  useEffect(() => {
    if (message.reason && message.reason !== 'ok') setOpen(true)
  }, [message.reason])
  if (!citations.length) return null
  return (
    <div className="fkb-cites">
      <button type="button" className="fkb-cites-toggle" onClick={() => setOpen((value) => !value)}>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={12} />
        引用 {citations.length} 条资料
      </button>
      {open ? citations.map((cite) => (
        <button key={cite.n} type="button" className="fkb-cite-card" onClick={() => onOpenFile(cite.path, cite.index)}>
          <span className="fkb-cite-n">{cite.n}</span>
          <div className="fkb-cite-main">
            <div className="fkb-cite-title">
              {cite.name} · 分段 {cite.index + 1}
              <span className="fkb-muted">（相关度 {cite.similarity}%）</span>
            </div>
            <div className="fkb-cite-text">{cite.snippet}</div>
          </div>
        </button>
      )) : null}
    </div>
  )
}

export function ChatView({ dataset, onNotify, onOpenFile }) {
  const [messages, setMessages] = useState([])
  const [model, setModel] = useState(null)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bodyRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    setMessages([])
    setInput('')
  }, [dataset.id])

  useEffect(() => {
    let alive = true
    kb.llm()
      .then((result) => { if (alive) setModel(result) })
      .catch(() => { if (alive) setModel({ present: false, available: false }) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    const node = bodyRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages])

  useEffect(() => {
    const node = inputRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = Math.min(node.scrollHeight, 160) + 'px'
  }, [input])

  async function send(text) {
    const question = (text !== undefined ? text : input).trim()
    if (!question || sending) return
    const history = messages.filter((item) => !item.pending).map((item) => ({ role: item.role, content: item.content }))
    const next = history.concat([{ role: 'user', content: question }])
    setMessages((previous) => previous.concat([
      { role: 'user', content: question },
      { role: 'assistant', content: '', pending: true },
    ]))
    setInput('')
    setSending(true)
    try {
      const result = await kb.chat({ id: dataset.id, messages: next, topK: (dataset.config && dataset.config.topK) || 6 })
      setMessages((previous) => {
        const copy = previous.slice()
        for (let index = copy.length - 1; index >= 0; index -= 1) {
          if (copy[index].pending) {
            copy[index] = {
              role: 'assistant',
              content: result.answer || '',
              citations: result.citations || [],
              reason: result.reason,
              message: result.message,
              pending: false,
            }
            break
          }
        }
        return copy
      })
    } catch (error) {
      setMessages((previous) => previous.map((item) => (item.pending ? { role: 'assistant', content: '', reason: 'error', message: error.message } : item)))
      onNotify(error.message, 'error')
    } finally {
      setSending(false)
      if (inputRef.current) inputRef.current.focus()
    }
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send()
    }
  }

  return (
    <div className="fkb-chat">
      <div className="fkb-chat-body" ref={bodyRef}>
        {model && !model.available ? (
          <div className="fkb-chat-warn">
            <Icon name="alert" size={14} />
            <span>
              {model.present
                ? '模型未就绪：宿主没有可用的 API Key，问答只会返回检索到的资料片段。'
                : '服务端没有提供模型服务（若是刚更新过插件，请完全退出应用再打开）。'}
            </span>
          </div>
        ) : null}
        <div className={'fkb-chat-inner' + (messages.length === 0 ? ' is-empty' : '')}>
          {messages.length === 0 ? (
            <div className="fkb-chat-empty">
              <div className="fkb-chat-brand">
                <Icon name="database" size={15} />
                <span>知识库</span>
              </div>
              <h3>向「{dataset.name}」提问</h3>
              <p>只基于已训练的资料作答，并标注引用分段。</p>
            </div>
          ) : null}

          {messages.map((message, index) => {
            if (message.role === 'user') {
              return (
                <div key={index} className="fkb-msg fkb-msg-user">
                  <div className="fkb-bubble">{message.content}</div>
                </div>
              )
            }
            const failed = message.reason && message.reason !== 'ok'
            return (
              <div key={index} className="fkb-msg">
                <span className="fkb-avatar"><Icon name="sparkle" size={15} /></span>
                <div className="fkb-msg-body">
                  {message.pending ? (
                    <span className="fkb-typing"><i /><i /><i /></span>
                  ) : message.content ? (
                    <div className="fkb-answer">{renderAnswer(message.content)}</div>
                  ) : (
                    <div className="fkb-notice fkb-notice-danger" style={{ marginBottom: 8 }}>
                      <Icon name="alert" size={15} />
                      <span>{message.message || '没有得到回答'}</span>
                    </div>
                  )}
                  {failed && message.content ? (
                    <div className="fkb-row-wrap" style={{ marginTop: 6 }}>
                      <Tag tone="warn">未接入模型</Tag>
                      <span className="fkb-muted">{message.message}</span>
                    </div>
                  ) : null}
                  {message.pending ? null : <CitationList message={message} onOpenFile={onOpenFile} />}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="fkb-composer">
        <div className="fkb-composer-card">
          <textarea
            ref={inputRef}
            rows={1}
            aria-label="向知识库提问"
            placeholder="向知识库提问，Enter 发送，Shift + Enter 换行"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            className="fkb-send"
            aria-label="发送"
            title="发送"
            disabled={sending || !input.trim()}
            onClick={() => send()}
          >
            <Icon name="arrowUp" size={16} stroke={2} />
          </button>
        </div>
        <div className="fkb-composer-hint">
          回答来自「{dataset.name}」已训练的 {(dataset.stats && dataset.stats.chunks) || 0} 个分段；答案里的 [n] 对应引用资料。
        </div>
      </div>
    </div>
  )
}
