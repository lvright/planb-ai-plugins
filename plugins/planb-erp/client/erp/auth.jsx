/**
 * 登录页与会话：把 ERP 工作台的访问收敛到真实账号。
 *
 * 会话存客户端 localStorage（token + 用户快照），关闭/重启应用后仍保持登录，进入时向宿主 /auth/me 校验并刷新身份；
 * 宿主不做全局 API token 强制，登录门卫由这里与 shell 共同负责。登录页沿用工作台的设计 token，
 * 组织切换、空 / 错 / 载三态与演示密码提示都在登录卡片内完成。
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { api, describeError } from './api.js'
import {
  Badge, Button, ErrorBlock, Field, FormGrid, Input, LoadingBlock, Modal, Select,
} from './ui.jsx'
import { ErpMark, Icon } from './icons.jsx'

const SESSION_KEY = 'planb-erp.auth.session'

export function readAuthSession() {
  try {
    let raw = window.localStorage.getItem(SESSION_KEY)
    // 兼容旧版本 sessionStorage 会话，读取后迁移到 localStorage 长效保存
    if (!raw) {
      raw = window.sessionStorage.getItem(SESSION_KEY)
      if (raw) {
        window.localStorage.setItem(SESSION_KEY, raw)
        window.sessionStorage.removeItem(SESSION_KEY)
      }
    }
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object' || !parsed.token || !parsed.user || !parsed.user.id) return null
    return parsed
  } catch {
    return null
  }
}

export function writeAuthSession(session) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch { /* 存储不可用时只保留内存会话 */ }
}

export function clearAuthSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch { /* 存储不可用时忽略 */ }
}

/** 把 /auth/login 的响应收敛成客户端会话；缺用户信息时返回 null。 */
export function sessionOfLogin(data) {
  const user = data && data.user && typeof data.user === 'object' ? data.user : null
  if (!user || !user.id) return null
  return {
    token: String(data.token || ''),
    user,
    role: data.role || null,
    permissions: Array.isArray(data.permissions) ? data.permissions : [],
    organization: data.organization || null,
    savedAt: new Date().toISOString(),
  }
}

export async function logoutRequest(token) {
  try {
    await api.post('/auth/logout', { token: token || '' })
  } catch (error) {
    // 宿主不可达也要允许本地退出，避免用户被锁在失效会话里
  }
}

function organizationLabelOf(organization) {
  if (!organization) return ''
  return String(organization.short_name || organization.name || organization.code || '')
}

export function LoginPage(props) {
  const { notice, onLogin } = props || {}
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [switching, setSwitching] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ organizationId: '', username: '', password: '' })

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await api.get('/auth/login-meta')
      setMeta(data)
      const currentId = data && data.currentId !== undefined && data.currentId !== null ? String(data.currentId) : ''
      const initialUsername = data && data.initialUsername ? String(data.initialUsername) : ''
      setForm((prev) => ({
        organizationId: currentId || prev.organizationId,
        username: prev.username || initialUsername,
        password: prev.password,
      }))
    } catch (loadFailure) {
      setLoadError(loadFailure)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const currentOrganizationId = meta && meta.currentId !== undefined && meta.currentId !== null ? String(meta.currentId) : ''
  const organization = meta ? meta.organization : null
  const organizations = meta && Array.isArray(meta.organizations) ? meta.organizations : []

  const organizationOptions = useMemo(() => organizations.map((item) => ({
    value: String(item.id),
    label: (item.code ? item.code + ' · ' : '') + (item.short_name || item.name || '未命名组织'),
  })), [organizations])

  const changeOrganization = async (event) => {
    const nextId = String(event.target.value || '')
    setForm((prev) => ({ ...prev, organizationId: nextId }))
    if (!nextId || nextId === currentOrganizationId) return
    setSwitching(nextId)
    setError('')
    try {
      await api.post('/organizations/' + encodeURIComponent(nextId) + '/switch')
      await load()
    } catch (switchError) {
      setError('切换组织失败：' + describeError(switchError))
    } finally {
      setSwitching('')
    }
  }

  const submit = async (event) => {
    if (event) event.preventDefault()
    if (submitting || switching) return
    const username = String(form.username || '').trim()
    const password = String(form.password || '')
    if (!username) { setError('请输入登录账号。'); return }
    if (!password) { setError('请输入登录密码。'); return }
    setSubmitting(true)
    setError('')
    try {
      if (form.organizationId && form.organizationId !== currentOrganizationId) {
        await api.post('/organizations/' + encodeURIComponent(form.organizationId) + '/switch')
      }
      const data = await api.post('/auth/login', { username, password })
      const session = sessionOfLogin(data)
      if (!session) throw new Error('登录响应缺少账号信息，请重试。')
      writeAuthSession(session)
      if (onLogin) onLogin(session)
    } catch (loginError) {
      setError(describeError(loginError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="erp-root erp-login-root">
      <div className="erp-login-shell">
        <aside className="erp-login-brand">
          <div className="erp-login-mark"><ErpMark size={26} /></div>
          <div className="erp-login-brand-name"><b>AI MOM</b><span>制造运营管理</span></div>
          <h1>登录 AI MOM</h1>
          <p>统一管理销售、采购、生产、库存与财务数据。</p>
        </aside>
        <main className="erp-login-card">
          {loading ? <LoadingBlock label="正在读取登录信息…" rows={4} /> : null}
          {!loading && loadError ? (
            <ErrorBlock title="登录信息读取失败" error={loadError} onRetry={() => { void load() }} />
          ) : null}
          {!loading && !loadError ? (
            <form className="erp-login-form" onSubmit={submit}>
              <div className="erp-login-head">
                <h2>账号登录</h2>
                <p>使用分配给您的账号登录</p>
              </div>
              {notice ? (
                <div className="erp-warning-box is-info">
                  <Icon name="info" size={14} />
                  <span>{notice}</span>
                </div>
              ) : null}
              {organizationOptions.length > 1 ? (
                <Field label="组织 / 账套" hint={switching ? '正在切换到所选账套…' : '切换组织会打开对应账套，需要使用该组织的账号登录。'}>
                  <Select
                    value={form.organizationId}
                    onChange={changeOrganization}
                    options={organizationOptions}
                    disabled={Boolean(switching) || submitting}
                    ariaLabel="选择组织账套"
                  />
                </Field>
              ) : (
                <div className="erp-login-org">
                  <Icon name="layers" size={13} />
                  <span>{meta && meta.loginOrgName ? meta.loginOrgName : (organization ? organizationLabelOf(organization) : '默认账套')}</span>
                </div>
              )}
              <Field label="登录账号" required>
                <Input
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  placeholder="输入登录账号"
                  autoFocus
                />
              </Field>
              <Field label="登录密码" required>
                <div className="erp-login-password">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    placeholder="输入登录密码"
                  />
                  <button
                    type="button"
                    className="erp-login-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? '隐藏密码' : '显示密码'}
                    title={showPassword ? '隐藏密码' : '显示密码'}
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} size={14} />
                  </button>
                </div>
              </Field>
              {error ? (
                <div className="erp-warning-box is-danger">
                  <Icon name="alert-circle" size={14} />
                  <span>{error}</span>
                </div>
              ) : null}
              <Button type="submit" variant="primary" size="lg" busy={submitting || Boolean(switching)}>登录</Button>
              <div className="erp-login-hint">忘记密码请联系系统管理员。</div>
            </form>
          ) : null}
        </main>
      </div>
    </div>
  )
}

export function ChangePasswordDialog(props) {
  const { open, onClose, onDone } = props || {}
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm({ oldPassword: '', newPassword: '', confirmPassword: '' })
    setError('')
    setBusy(false)
  }, [open])

  const submit = async () => {
    if (busy) return
    if (!form.oldPassword) { setError('请输入原密码。'); return }
    if (String(form.newPassword || '').length < 6) { setError('新密码至少 6 位。'); return }
    if (form.newPassword !== form.confirmPassword) { setError('两次输入的新密码不一致。'); return }
    setBusy(true)
    setError('')
    try {
      await api.post('/auth/change-password', { oldPassword: form.oldPassword, newPassword: form.newPassword })
      if (onDone) onDone()
      if (onClose) onClose()
    } catch (changeError) {
      setError(describeError(changeError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      title="修改密码"
      size="sm"
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>取消</Button>
          <Button variant="primary" onClick={submit} busy={busy}>保存新密码</Button>
        </>
      )}
    >
      {error ? (
        <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
          <Icon name="alert-circle" size={14} />
          <span>{error}</span>
        </div>
      ) : null}
      <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
        密码使用加盐哈希保存在本机账套，忘记密码可由系统管理员在「用户与角色」重置。
      </div>
      <FormGrid columns={1}>
        <Field label="原密码" required>
          <Input type="password" value={form.oldPassword} onChange={(event) => setForm({ ...form, oldPassword: event.target.value })} />
        </Field>
        <Field label="新密码" required hint="至少 6 位">
          <Input type="password" value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} />
        </Field>
        <Field label="确认新密码" required>
          <Input type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
        </Field>
      </FormGrid>
    </Modal>
  )
}
