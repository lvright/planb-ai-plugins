/**
 * ERP 工作台外壳：顶部工具带 + 内部导航 + 页面区域 + 命令面板 / 提示 / 确认框。
 *
 * 从 /bootstrap 读取公司、期间与存储状态，把期间和导航状态放在本地存储里；
 * 页面组件通过 ErpContext 拿到这些共享状态，不需要各自请求 bootstrap。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import {
  ChangePasswordDialog, LoginPage, clearAuthSession, logoutRequest, readAuthSession, writeAuthSession,
} from './auth.jsx'
import { ErpContext, useLocalState, useQuery } from './hooks.js'
import { NAV_GROUPS, PAGES, DEFAULT_PAGE, QUICK_ACTIONS } from './nav.js'
import { getPageComponent } from './pages/registry.jsx'
import { Icon, ErpMark } from './icons.jsx'
import { Button, IconButton, ConfirmDialog, ErrorBlock, LoadingBlock, Input } from './ui.jsx'
import { openHostAssistantChat } from './assistant.jsx'
import { initials, roleLabel } from './format.js'

const PAGE_KEY = 'planb-erp.page'
const PERIOD_KEY = 'planb-erp.period'
const NAV_COLLAPSED_KEY = 'planb-erp.nav-collapsed'
const GROUP_KEY = 'planb-erp.groups'
const TABS_KEY = 'planb-erp.tabs'


function ToastHost(props) {
  const { toasts } = props
  return (
    <div className="erp-toast-host">
      {toasts.map((item) => (
        <div className={'erp-toast is-' + (item.tone || 'success')} key={item.id}>
          <Icon name={item.tone === 'danger' ? 'alert-circle' : item.tone === 'warning' ? 'alert-triangle' : 'check-circle'} size={15} />
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * 顶栏下拉定位：统一用 fixed 挂在触发按钮下方并限制在视口内。
 * 顶栏高度和页面滚动都会影响绝对定位，fixed 可避免下拉被顶栏、页签或页面内容遮挡。
 */
function useAnchoredMenu(ref, width) {
  const [layout, setLayout] = useState(null)
  useEffect(() => {
    const host = ref.current ? ref.current.parentElement : null
    const trigger = host ? host.querySelector('button') : null
    if (!trigger) return undefined
    const update = () => {
      const rect = trigger.getBoundingClientRect()
      const topbar = trigger.closest ? trigger.closest('.erp-topbar') : null
      const topbarRect = topbar ? topbar.getBoundingClientRect() : null
      const anchorBottom = Math.max(rect.bottom, topbarRect ? topbarRect.bottom : 0)
      const viewWidth = window.innerWidth || 1200
      const viewHeight = window.innerHeight || 800
      const menuWidth = Math.min(width, viewWidth - 16)
      const left = Math.max(8, Math.min(rect.right - menuWidth, viewWidth - menuWidth - 8))
      const top = Math.min(anchorBottom + 8, viewHeight - 160)
      setLayout({
        left, top, width: menuWidth,
        maxHeight: Math.max(200, Math.min(420, viewHeight - top - 12)),
      })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [])
  return layout
}

function PeriodMenu(props) {
  const { periods, value, onSelect, onClose } = props
  const ref = useRef(null)
  const menuLayout = useAnchoredMenu(ref, 260)
  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onClose()
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [onClose])
  return (
    <div
      ref={ref}
      style={{
        position: 'fixed', left: menuLayout ? menuLayout.left : 0, top: menuLayout ? menuLayout.top : 0,
        width: menuLayout ? menuLayout.width : 260, maxHeight: menuLayout ? menuLayout.maxHeight : 360,
        visibility: menuLayout ? 'visible' : 'hidden', zIndex: 60, overflowY: 'auto',
        background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 9,
        boxShadow: 'var(--shadow-lg)', padding: 5,
      }}
    >
      <div style={{ padding: '6px 9px 7px', fontSize: 12, color: 'var(--ink-3)' }}>选择查看期间（已结账期间为只读）</div>
      {periods.map((period) => (
        <button
          key={period.id}
          type="button"
          onClick={() => { onSelect(period.period); onClose() }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 9px',
            border: 0, borderRadius: 6, background: period.period === value ? 'var(--accent-soft)' : 'transparent',
            color: period.period === value ? 'var(--accent-strong)' : 'var(--ink-2)', cursor: 'pointer', fontSize: 12, textAlign: 'left',
          }}
        >
          <span style={{ flex: 1 }}>{period.year} 年 {period.month} 月</span>
          <span className={'erp-badge is-' + (period.status === 'closed' ? 'neutral' : 'success')}>
            {period.status === 'closed' ? '已结账' : '进行中'}
          </span>
        </button>
      ))}
    </div>
  )
}

function OrganizationMenu(props) {
  const { organizations, value, switchingId, onSelect, onClose, onManage, onCompany } = props
  const ref = useRef(null)
  const menuLayout = useAnchoredMenu(ref, 284)
  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onClose()
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [onClose])
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="切换组织"
      style={{
        position: 'fixed', left: menuLayout ? menuLayout.left : 0, top: menuLayout ? menuLayout.top : 0,
        width: menuLayout ? menuLayout.width : 284, maxHeight: menuLayout ? menuLayout.maxHeight : 380,
        visibility: menuLayout ? 'visible' : 'hidden', zIndex: 60, overflowY: 'auto',
        background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 9,
        boxShadow: 'var(--shadow-lg)', padding: 5,
      }}
    >
      <div style={{ padding: '6px 9px 7px', fontSize: 12, color: 'var(--ink-3)' }}>切换组织（切换后回工作台，单据与报表按新账套显示）</div>
      {organizations.map((org, index) => {
        const id = org && org.id !== undefined && org.id !== null ? String(org.id) : ''
        const active = id !== '' && id === String(value)
        const busy = id !== '' && id === String(switchingId)
        const label = (org && (org.short_name || org.name)) || (id ? '组织 ' + id : '未命名组织')
        return (
          <button
            key={id || label + '-' + index}
            type="button"
            disabled={active || busy}
            aria-current={active ? 'true' : undefined}
            onClick={() => { if (!active && !busy) onSelect(org) }}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 9px',
              border: 0, borderRadius: 6, background: active ? 'var(--accent-soft)' : 'transparent',
              color: active ? 'var(--accent-strong)' : 'var(--ink-2)',
              cursor: active || busy ? 'default' : 'pointer', fontSize: 12, textAlign: 'left',
            }}
          >
            <Icon name={active ? 'check-circle' : 'building'} size={13} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
            {org && org.code ? <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>{org.code}</span> : null}
            {active ? <span className="erp-badge is-success">当前</span> : busy ? <span className="erp-spinner" /> : null}
          </button>
        )
      })}
      {(onManage || onCompany) ? (
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 4, paddingTop: 4 }}>
          {onCompany ? (
            <button
              type="button"
              onClick={() => { onCompany(); onClose() }}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 9px',
                border: 0, borderRadius: 6, background: 'transparent', color: 'var(--ink-2)', cursor: 'pointer', fontSize: 12, textAlign: 'left',
              }}
            >
              <Icon name="building" size={13} />
              <span>公司信息</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => { onManage(); onClose() }}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 9px',
              border: 0, borderRadius: 6, background: 'transparent', color: 'var(--ink-2)', cursor: 'pointer', fontSize: 12, textAlign: 'left',
            }}
          >
            <Icon name="settings" size={13} />
            <span>管理组织</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}

function UserMenu(props) {
  const {
    user, roleName, departmentName, organizationName, employeeName,
    canManage, onChangePassword, onManage, onLogout, onClose,
  } = props
  const ref = useRef(null)
  const menuLayout = useAnchoredMenu(ref, 300)
  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onClose()
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [onClose])
  const name = (user && (user.display_name || user.username)) || '未命名用户'
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="当前用户"
      className="erp-user-menu"
      style={{
        position: 'fixed', left: menuLayout ? menuLayout.left : 0, top: menuLayout ? menuLayout.top : 0,
        width: menuLayout ? menuLayout.width : 300, maxHeight: menuLayout ? menuLayout.maxHeight : 460,
        visibility: menuLayout ? 'visible' : 'hidden', overflowY: 'auto',
      }}
    >
      <div className="erp-user-menu-head">
        <span className="erp-avatar" style={{ width: 34, height: 34, fontSize: 14 }}>{initials(name).slice(0, 1)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="erp-user-menu-name">{name}</div>
          <div className="erp-user-menu-sub">
            {user && user.username ? '@' + user.username : ''}
            {user && user.username && roleName ? ' · ' : ''}
            {roleName || ''}
          </div>
        </div>
      </div>
      <div className="erp-user-menu-meta">
        <div><Icon name="briefcase" size={12} /><span>部门：{departmentName || '未指定'}</span></div>
        <div><Icon name="building" size={12} /><span>组织：{organizationName || '当前账套'}</span></div>
        {employeeName ? <div><Icon name="user" size={12} /><span>员工：{employeeName}</span></div> : null}
        {user && user.last_login ? <div><Icon name="clock" size={12} /><span>上次登录：{user.last_login}</span></div> : null}
      </div>
      <div className="erp-user-menu-divider" />
      {canManage && onManage ? (
        <button type="button" className="erp-user-menu-item" onClick={() => { onManage(); onClose() }}>
          <Icon name="users" size={13} />
          <span>用户与角色管理</span>
        </button>
      ) : null}
      <button type="button" className="erp-user-menu-item" onClick={() => { onChangePassword(); onClose() }}>
        <Icon name="lock" size={13} />
        <span>修改密码</span>
      </button>
      <div className="erp-user-menu-divider" />
      <button type="button" className="erp-user-menu-item is-danger" onClick={() => { onLogout(); onClose() }}>
        <Icon name="log-out" size={13} />
        <span>退出登录</span>
      </button>
    </div>
  )
}

function CommandPalette(props) {
  const { open, onClose, onNavigate } = props
  const [keyword, setKeyword] = useState('')
  const inputRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    setKeyword('')
    const timer = setTimeout(() => { if (inputRef.current) inputRef.current.focus() }, 30)
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey) }
  }, [open, onClose])
  if (!open) return null
  const text = keyword.trim().toLowerCase()
  const ranked = []
  const rankOf = (label, haystack) => {
    if (!text) return 0
    const labelText = label.toLowerCase()
    if (labelText === text) return 0
    if (labelText.startsWith(text)) return 1
    if (labelText.includes(text)) return 2
    return haystack.includes(text) ? 3 : 99
  }
  for (const group of NAV_GROUPS) {
    if (group.page) {
      const haystack = (group.label + ' 首页').toLowerCase()
      const score = rankOf(group.label, haystack)
      if (score < 99) ranked.push({ page: group.page, label: group.label, hint: '首页', icon: group.icon, score })
    }
    for (const item of group.items) {
      const haystack = (item.label + ' ' + group.label + ' ' + (item.section || '')).toLowerCase()
      const score = rankOf(item.label, haystack)
      if (score < 99) ranked.push({ page: item.id, label: item.label, hint: group.label + (item.section ? ' / ' + item.section : ''), icon: item.icon, score })
    }
  }
  const items = ranked.sort((left, right) => left.score - right.score || left.label.length - right.label.length).map(({ score, ...item }) => item)
  const actions = QUICK_ACTIONS.filter((item) => !text || item.label.toLowerCase().includes(text))
  const list = [...actions, ...items].slice(0, 40)
  const run = (page) => { onNavigate(page); onClose() }
  return (
    <div className="erp-command-mask" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="erp-command" role="dialog" aria-modal="true" aria-label="全局搜索">
        <input
          ref={inputRef}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="搜索菜单、报表或操作…"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && list.length) run(list[0].page)
          }}
        />
        <div className="erp-command-list">
          {list.length ? list.map((item, index) => (
            <button type="button" className="erp-command-item" key={item.page + '-' + index} onClick={() => run(item.page)}>
              <Icon name={item.icon || 'grid'} size={14} />
              <span>{item.label}</span>
              <span className="erp-cmd-hint">{item.hint}</span>
            </button>
          )) : <div className="erp-command-empty">没有匹配的菜单</div>}
        </div>
      </div>
    </div>
  )
}

function ShellSkeleton() {
  return (
    <div className="erp-root">
      <div className="erp-topbar">
        <div className="erp-brand">
          <span className="erp-brand-mark"><ErpMark size={19} /></span>
          <span className="erp-brand-name"><b>AI MOM</b><span>制造运营管理</span></span>
        </div>
        <span className="erp-top-divider" />
        <span className="erp-skeleton" style={{ width: 180, height: 14 }} />
        <span className="erp-top-spacer" />
        <span className="erp-skeleton" style={{ width: 90, height: 22, borderRadius: 999 }} />
      </div>
      <div className="erp-body">
        <div className="erp-nav">
          <div className="erp-nav-scroll" style={{ padding: 12 }}>
            {Array.from({ length: 9 }).map((_, index) => (
              <div className="erp-skeleton" key={index} style={{ height: 12, width: (60 + (index % 4) * 9) + '%', margin: '12px 6px' }} />
            ))}
          </div>
        </div>
        <div className="erp-main">
          <div className="erp-main-scroll">
            <LoadingBlock label="正在连接 ERP 数据服务…" rows={8} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function ErpSidebarEntry(props) {
  const { size = 16 } = props || {}
  return <ErpMark size={size} />
}

function LoginBooting() {
  return (
    <div className="erp-root erp-login-root">
      <div className="erp-login-boot"><LoadingBlock label="正在校验登录会话…" rows={4} /></div>
    </div>
  )
}

/**
 * 登录门卫：sessionStorage 有会话时先向 /auth/me 校验，通过才渲染工作台；
 * 未登录、会话失效或切换组织后回到登录页，工作台内部不再提供免密切换操作员。
 */
export function ErpShell() {
  const [session, setSession] = useState(() => readAuthSession())
  const [checking, setChecking] = useState(() => Boolean(readAuthSession()))
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const stored = readAuthSession()
    if (!stored) {
      setSession(null)
      setChecking(false)
      return undefined
    }
    let cancelled = false
    api.get('/auth/me')
      .then((data) => {
        if (cancelled) return
        if (!data || data.authenticated !== true || !data.user) {
          clearAuthSession()
          setSession(null)
          setNotice('登录会话已失效，请重新登录。')
          return
        }
        if (String(data.user.id) !== String(stored.user && stored.user.id)) {
          clearAuthSession()
          setSession(null)
          setNotice('当前账套的登录身份已变化，请重新登录。')
          return
        }
        const next = {
          ...stored,
          user: data.user,
          role: data.role || stored.role,
          permissions: Array.isArray(data.permissions) ? data.permissions : stored.permissions,
          organization: data.organization || stored.organization,
        }
        writeAuthSession(next)
        setSession(next)
      })
      .catch(() => {
        // 宿主暂时不可达时不直接清会话，工作台会展示连接错误并提供重试
        if (!cancelled) setSession(stored)
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })
    return () => { cancelled = true }
  }, [])

  const finishLogin = useCallback((nextSession) => {
    writeAuthSession(nextSession)
    setNotice('')
    setSession(nextSession)
    setChecking(false)
  }, [])

  const finishLogout = useCallback((message) => {
    clearAuthSession()
    setSession(null)
    setNotice(message || '')
    setChecking(false)
  }, [])

  if (checking) return <LoginBooting />
  if (!session) return <LoginPage notice={notice} onLogin={finishLogin} />
  return <ErpWorkspace session={session} onLogout={finishLogout} />
}

function ErpWorkspace(props) {
  const session = props && props.session ? props.session : null
  const onLogout = props && typeof props.onLogout === 'function' ? props.onLogout : () => undefined
  const bootstrapQuery = useQuery('/bootstrap')
  const bootstrap = bootstrapQuery.data
  const organizationQuery = useQuery('/organizations')
  // 顶栏待办角标：assigned=1 只统计当前节点由当前操作员审批的待办，与审批中心「待我审批」同口径
  const approvalQuery = useQuery('/approvals', { status: 'pending', assigned: 1, page: 1, pageSize: 1 })
  // 顶栏未读消息角标：与消息中心按同一接收人口径统计本人未读通知
  const notificationQuery = useQuery('/notifications/unread-count')
  const assistantConfigQuery = useQuery('/assistant/config')
  const [page, setPage] = useLocalState(PAGE_KEY, DEFAULT_PAGE)
  const [periodSetting, setPeriodSetting] = useLocalState(PERIOD_KEY, '')
  const [navCollapsed, setNavCollapsed] = useLocalState(NAV_COLLAPSED_KEY, false)
  const [groupState, setGroupState] = useLocalState(GROUP_KEY, { home: true })
  const [openTabs, setOpenTabs] = useLocalState(TABS_KEY, [DEFAULT_PAGE])
  const [commandOpen, setCommandOpen] = useState(false)
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false)
  const [orgMenuOpen, setOrgMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [tabMenu, setTabMenu] = useState(null)
  const tabMenuRef = useRef(null)
  const tabbarRef = useRef(null)
  const [switchingOrg, setSwitchingOrg] = useState('')
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [toasts, setToasts] = useState([])
  const [confirmState, setConfirmState] = useState(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [autoCompact, setAutoCompact] = useState(false)
  const [forceExpanded, setForceExpanded] = useState(false)
  const rootRef = useRef(null)
  const mainRef = useRef(null)
  const toastId = useRef(0)

  const refreshBootstrap = useCallback(() => {
    bootstrapQuery.reload()
    setRefreshTick((value) => value + 1)
  }, [bootstrapQuery])

  const pendingApprovalCount = approvalQuery.data && approvalQuery.data.summary
    ? Number(approvalQuery.data.summary.pending) || 0
    : 0
  const unreadNotificationCount = notificationQuery.data
    ? Number(notificationQuery.data.unread_count) || 0
    : 0

  const periods = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
  const periodValue = useMemo(() => {
    if (!bootstrap) return ''
    const found = periods.find((item) => item.period === periodSetting)
    return found ? found.period : bootstrap.currentPeriod
  }, [bootstrap, periods, periodSetting])

  const setCurrentPeriod = useCallback((next) => {
    setPeriodSetting(next || '')
  }, [setPeriodSetting])

  // 组织列表优先取 /organizations；宿主未启用多组织时退回 bootstrap 字段，两者都没有则隐藏切换区。
  const organizations = useMemo(() => {
    const data = organizationQuery.data || {}
    if (Array.isArray(data.organizations) && data.organizations.length) return data.organizations
    if (bootstrap && Array.isArray(bootstrap.organizations) && bootstrap.organizations.length) return bootstrap.organizations
    const current = bootstrap && bootstrap.currentOrganization
    return current && typeof current === 'object' ? [current] : []
  }, [organizationQuery.data, bootstrap])

  const currentOrganizationId = useMemo(() => {
    const data = organizationQuery.data || {}
    if (data.currentId !== undefined && data.currentId !== null) return data.currentId
    if (bootstrap && bootstrap.currentId !== undefined && bootstrap.currentId !== null) return bootstrap.currentId
    const marked = organizations.find((item) => item && (item.current === true || item.is_current === true))
    return marked ? marked.id : ''
  }, [organizationQuery.data, bootstrap, organizations])

  const currentOrganization = useMemo(() => {
    const fromBootstrap = bootstrap && bootstrap.currentOrganization && typeof bootstrap.currentOrganization === 'object'
      ? bootstrap.currentOrganization
      : null
    if (fromBootstrap) return fromBootstrap
    return organizations.find((item) => String(item.id) === String(currentOrganizationId)) || null
  }, [bootstrap, organizations, currentOrganizationId])

  const organizationLabel = currentOrganization ? String(currentOrganization.short_name || currentOrganization.name || '') : ''

  // 当前操作员：以宿主 bootstrap 为准；bootstrap 未返回时用登录会话里的用户快照兜底
  const currentUser = useMemo(() => {
    if (bootstrap && bootstrap.currentUser && typeof bootstrap.currentUser === 'object') return bootstrap.currentUser
    if (session && session.user && typeof session.user === 'object') return session.user
    const users = bootstrap && Array.isArray(bootstrap.users) ? bootstrap.users : []
    const first = users.find((item) => item && (!item.status || item.status === 'active'))
    return first || { id: 0, username: 'system', display_name: '系统管理员', role: 'admin' }
  }, [bootstrap, session])
  const currentRole = (bootstrap && bootstrap.currentRole) || currentUser.role || 'viewer'
  const permissions = useMemo(() => {
    if (bootstrap && Array.isArray(bootstrap.permissions)) return bootstrap.permissions
    if (session && Array.isArray(session.permissions)) return session.permissions
    return []
  }, [bootstrap, session])
  const can = useCallback((permission) => {
    if (!permission) return true
    return Array.isArray(permissions) && permissions.includes(permission)
  }, [permissions])

  const navigate = useCallback((nextPage) => {
    const target = PAGES[nextPage] ? nextPage : DEFAULT_PAGE
    setPage(target)
    setOpenTabs((prev) => {
      const list = Array.isArray(prev) ? prev.filter((item) => PAGES[item]) : []
      return list.includes(target) ? list : [...list, target]
    })
    if (mainRef.current) mainRef.current.scrollTop = 0
    const group = PAGES[target].group
    setGroupState((prev) => ({ ...prev, [group]: true }))
  }, [setPage, setOpenTabs, setGroupState])

  const toast = useCallback((message, tone = 'success') => {
    const id = ++toastId.current
    setToasts((prev) => [...prev, { id, message: String(message || ''), tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3400)
  }, [])

  // AI 助手不在插件内嵌聊天：直接切到 PlanB 原生对话窗口（左侧会话列表 + 宿主会话）。
  const openAssistantWindow = useCallback(async () => {
    try {
      const result = await openHostAssistantChat(assistantConfigQuery.data || {})
      if (!result.ok) toast(result.reason || '无法打开 AI 对话', 'warning')
      else toast('已在左侧打开 PlanB AI 对话', 'success')
    } catch (error) {
      toast(error && error.message ? error.message : '打开 AI 对话失败', 'danger')
    }
  }, [assistantConfigQuery.data, toast])

  const confirm = useCallback((options) => new Promise((resolve) => {
    setConfirmState({ options: options || {}, resolve })
  }), [])

  // 切换组织会更换当前账套并清空宿主当前操作员：回到登录页，用该组织的账号重新登录
  const switchOrganization = useCallback(async (org) => {
    if (!org || switchingOrg) return
    setSwitchingOrg(String(org.id))
    try {
      await api.post('/organizations/' + encodeURIComponent(org.id) + '/switch')
      setOrgMenuOpen(false)
      onLogout('已切换到组织「' + (org.short_name || org.name || org.code || org.id) + '」，请使用该组织账号重新登录。')
    } catch (error) {
      toast(error && error.message ? error.message : '切换组织失败', 'danger')
    } finally {
      setSwitchingOrg('')
    }
  }, [switchingOrg, toast, onLogout])

  // 退出登录：先清宿主当前操作员，再清客户端会话；宿主不可达也要允许本地退出
  const logout = useCallback(async () => {
    setUserMenuOpen(false)
    setChangePasswordOpen(false)
    try {
      await logoutRequest(session ? session.token : '')
    } catch (error) {
      // logoutRequest 已吞掉错误，这里只兜底
    }
    onLogout('已退出登录，请重新输入密码。')
  }, [session, onLogout])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return undefined
    const update = () => {
      const width = node.clientWidth || 0
      setAutoCompact(width > 0 && width < 760)
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [bootstrap])

  useEffect(() => {
    window.__ERP_CONTEXT__ = {
      page,
      user: currentUser ? (currentUser.username || currentUser.display_name || '') : '',
      org: organizationLabel || '',
    }
  }, [page, currentUser, organizationLabel])

  useEffect(() => {
    if (!autoCompact) setForceExpanded(false)
  }, [autoCompact])

  // 审批 / 消息页完成操作后会 refreshBootstrap，这里同步刷新顶栏待审批与未读消息角标
  useEffect(() => {
    if (refreshTick > 0) {
      approvalQuery.reload()
      notificationQuery.reload()
    }
  }, [refreshTick, approvalQuery.reload, notificationQuery.reload])

  useEffect(() => {
    const group = PAGES[page] ? PAGES[page].group : ''
    if (!group) return
    setGroupState((prev) => (prev[group] ? prev : { ...prev, [group]: true }))
  }, [page, setGroupState])

  useEffect(() => {
    setOpenTabs((prev) => {
      const list = Array.isArray(prev) ? prev.filter((item) => PAGES[item]) : []
      if (!list.length) return [DEFAULT_PAGE]
      return list.includes(page) ? list : [...list, page]
    })
  }, [page, setOpenTabs])

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(true)
        return
      }
      if (event.key === 'Escape') {
        if (commandOpen) setCommandOpen(false)
        if (periodMenuOpen) setPeriodMenuOpen(false)
        if (orgMenuOpen) setOrgMenuOpen(false)
        if (userMenuOpen) setUserMenuOpen(false)
      }
      if (!typing && event.key === 'F5') {
        event.preventDefault()
        refreshBootstrap()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commandOpen, periodMenuOpen, orgMenuOpen, userMenuOpen, refreshBootstrap])

  useEffect(() => {
    if (!tabMenu) return undefined
    const onDown = (event) => {
      if (tabMenuRef.current && tabMenuRef.current.contains(event.target)) return
      setTabMenu(null)
    }
    const onKey = (event) => { if (event.key === 'Escape') setTabMenu(null) }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', () => setTabMenu(null), { once: true })
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey) }
  }, [tabMenu])

  const openTabMenuAt = (tabId, clientX, clientY) => {
    const width = 176
    const height = 196
    setTabMenu({
      tabId,
      x: Math.max(8, Math.min(clientX, (window.innerWidth || 1200) - width - 8)),
      y: Math.max(8, Math.min(clientY, (window.innerHeight || 800) - height - 8)),
    })
  }

  const closeTabs = (kind, targetId) => {
    const tabs = (Array.isArray(openTabs) ? openTabs : []).filter((item) => PAGES[item])
    const targetIndex = tabs.indexOf(targetId)
    if (targetIndex < 0) { setTabMenu(null); return }
    let keep = tabs
    if (kind === 'all') keep = [DEFAULT_PAGE]
    else if (kind === 'others') keep = [DEFAULT_PAGE, targetId]
    else if (kind === 'left') keep = tabs.filter((id, index) => index >= targetIndex || id === DEFAULT_PAGE)
    else if (kind === 'right') keep = tabs.filter((id, index) => index <= targetIndex || id === DEFAULT_PAGE)
    else if (kind === 'current') keep = tabs.filter((id) => id !== targetId)
    if (!keep.includes(DEFAULT_PAGE)) keep.unshift(DEFAULT_PAGE)
    const next = tabs.filter((id) => keep.includes(id))
    if (!next.length) next.push(DEFAULT_PAGE)
    setOpenTabs(next)
    if (!next.includes(page)) {
      const fallback = kind === 'all' ? DEFAULT_PAGE : (next.includes(targetId) ? targetId : next[Math.max(0, Math.min(targetIndex - 1, next.length - 1))])
      navigate(fallback)
    } else if (kind === 'others') {
      navigate(targetId)
    }
    setTabMenu(null)
  }

  useEffect(() => {
    const node = tabbarRef.current
    if (!node) return
    const active = node.querySelector('.erp-tabbar-item.is-active')
    if (active && typeof active.scrollIntoView === 'function') active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [page, openTabs.length])

  const contextValue = useMemo(() => ({
    bootstrap,
    refreshBootstrap,
    refreshTick,
    page,
    pageInfo: PAGES[page] || PAGES[DEFAULT_PAGE],
    navigate,
    currentPeriod: periodValue,
    setCurrentPeriod,
    currentUser,
    role: currentRole,
    permissions,
    can,
    toast,
    confirm,
    storage: bootstrap ? bootstrap.storage : null,
  }), [bootstrap, refreshTick, page, navigate, periodValue, setCurrentPeriod, currentUser, currentRole, permissions, can, toast, confirm, refreshBootstrap])

  if (bootstrapQuery.loading && !bootstrap) return <ShellSkeleton />
  if (bootstrapQuery.error && !bootstrap) {
    return (
      <div className="erp-root" style={{ padding: 24 }}>
        <div style={{ maxWidth: 720, margin: '48px auto' }}>
          <ErrorBlock title="ERP 数据服务暂不可用" error={bootstrapQuery.error} onRetry={() => bootstrapQuery.reload()} />
          <div style={{ marginTop: 12, fontSize: 12, color: 'var(--ink-3)' }}>
            请确认 planb-erp 插件宿主半部已启用；数据库默认位于 iuniva 数据目录的 erp 子目录。
          </div>
        </div>
      </div>
    )
  }
  if (!bootstrap) return <ShellSkeleton />

  const company = bootstrap.company || {}
  const currentPeriodRow = periods.find((item) => item.period === periodValue)
  const periodOpen = currentPeriodRow ? currentPeriodRow.status !== 'closed' : true
  const PageComponent = getPageComponent(page) || null
  const pageInfo = PAGES[page] || PAGES[DEFAULT_PAGE]
  const groups = NAV_GROUPS
  const activeGroup = pageInfo.group
  const compactNav = forceExpanded ? false : (navCollapsed || autoCompact)

  const toggleGroup = (groupId) => {
    setGroupState((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
  }

  const selectGroupWhenCollapsed = (groupId) => {
    const group = groups.find((item) => item.id === groupId)
    if (group && group.page) { navigate(group.page); return }
    setGroupState((prev) => ({ ...prev, [groupId]: true }))
    if (group && group.items.length) navigate(group.items[0].id)
  }

  const closeTab = (pageId) => {
    const source = (Array.isArray(openTabs) ? openTabs : []).filter((item) => PAGES[item])
    const list = source.filter((item) => item !== pageId)
    if (!list.length) {
      setOpenTabs([DEFAULT_PAGE])
      if (page === pageId) navigate(DEFAULT_PAGE)
      return
    }
    setOpenTabs(list)
    if (page === pageId) {
      const index = source.indexOf(pageId)
      const fallback = list[Math.min(Math.max(index, 0), list.length - 1)] || DEFAULT_PAGE
      navigate(fallback)
    }
  }

  const toggleNav = () => {
    if (forceExpanded) {
      setForceExpanded(false)
      return
    }
    if (autoCompact) {
      setForceExpanded(true)
      setNavCollapsed(false)
      return
    }
    setNavCollapsed((value) => !value)
  }

  return (
    <ErpContext.Provider value={contextValue}>
      <div className="erp-root" ref={rootRef}>
        <header className="erp-topbar">
          <button
            type="button"
            className="erp-assistant-btn"
            onClick={() => { void openAssistantWindow() }}
            title="AI 助手（打开宿主对话）"
            aria-label="打开 AI 助手"
          >
            <Icon name="sparkles" size={14} />
            <span>AI 助手</span>
          </button>
          <div className="erp-brand">
            <span className="erp-brand-mark"><ErpMark size={19} /></span>
            <span className="erp-brand-name"><b>AI MOM</b><span>制造运营管理</span></span>
          </div>
          <span className="erp-top-divider" />
          {organizations.length ? (
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <button
                type="button"
                className="erp-top-pill"
                onClick={() => setOrgMenuOpen((value) => !value)}
                title="切换组织（多账套）"
                aria-haspopup="menu"
                aria-expanded={orgMenuOpen ? 'true' : 'false'}
              >
                <Icon name="layers" size={13} />
                <span style={{ maxWidth: 118, overflow: 'hidden', textOverflow: 'ellipsis' }}>{organizationLabel || '未命名组织'}</span>
                <Icon name="chevron-down" size={11} />
              </button>
              {orgMenuOpen ? (
                <OrganizationMenu
                  organizations={organizations}
                  value={currentOrganizationId}
                  switchingId={switchingOrg}
                  onSelect={switchOrganization}
                  onClose={() => setOrgMenuOpen(false)}
                  onManage={PAGES.organizations ? () => navigate('organizations') : null}
                  onCompany={() => navigate('company')}
                />
              ) : null}
            </div>
          ) : null}
          <span className="erp-top-spacer" />
          <button type="button" className="erp-search" onClick={() => setCommandOpen(true)}>
            <Icon name="search" size={13} />
            <span className="erp-search-label">搜索菜单、报表或操作</span>
            <kbd>⌘K</kbd>
          </button>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={'erp-top-icon ' + (periodOpen ? 'is-open' : 'is-closed')}
              onClick={() => setPeriodMenuOpen((value) => !value)}
              title={'切换查看期间：' + (periodValue || '未开账') + ' · ' + (periodOpen ? '进行中' : '已结账')}
              aria-label={'当前期间 ' + (periodValue || '未开账') + '，' + (periodOpen ? '进行中' : '已结账')}
            >
              <Icon name={periodOpen ? 'calendar' : 'lock'} size={15} />
            </button>
            {periodMenuOpen ? (
              <PeriodMenu
                periods={periods}
                value={periodValue}
                onClose={() => setPeriodMenuOpen(false)}
                onSelect={(value) => { setCurrentPeriod(value); toast('已切换到 ' + value + ' 期间', 'success') }}
              />
            ) : null}
          </div>
          <button
            type="button"
            className="erp-top-icon"
            onClick={() => navigate('notifications')}
            title={'未读消息 ' + unreadNotificationCount + ' 条，点击进入消息中心'}
            aria-label={'未读消息 ' + unreadNotificationCount + ' 条，点击进入消息中心'}
          >
            <Icon name="bell" size={15} />
            {unreadNotificationCount > 0 ? <span className="erp-top-icon-badge is-danger">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span> : null}
          </button>
          <button
            type="button"
            className="erp-top-icon"
            onClick={() => navigate('approvals')}
            title={'待我审批 ' + pendingApprovalCount + ' 条，点击进入审批中心'}
            aria-label={'待我审批 ' + pendingApprovalCount + ' 条，点击进入审批中心'}
          >
            <Icon name="check-circle" size={15} />
            {pendingApprovalCount > 0 ? <span className="erp-top-icon-badge is-danger">{pendingApprovalCount > 99 ? '99+' : pendingApprovalCount}</span> : null}
          </button>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="erp-user-pill"
              onClick={() => setUserMenuOpen((value) => !value)}
              title={'当前操作员：' + (currentUser.display_name || currentUser.username) + '（' + roleLabel(currentRole) + '）'}
              aria-haspopup="menu"
              aria-expanded={userMenuOpen ? 'true' : 'false'}
            >
              <span className="erp-avatar">{initials(currentUser.display_name || currentUser.username).slice(0, 1)}</span>
            </button>
            {userMenuOpen ? (
              <UserMenu
                user={currentUser}
                roleName={roleLabel(currentRole)}
                departmentName={currentUser.department_name || ''}
                organizationName={organizationLabel}
                employeeName={currentUser.employee_name || ''}
                canManage={can('system.manage')}
                onChangePassword={() => setChangePasswordOpen(true)}
                onManage={PAGES['system-users'] ? () => navigate('system-users') : null}
                onLogout={logout}
                onClose={() => setUserMenuOpen(false)}
              />
            ) : null}
          </div>
        </header>

        <div className="erp-body">
          <nav className={'erp-nav ' + (compactNav ? 'is-collapsed' : '')} aria-label="ERP 导航">
            <div className="erp-nav-scroll">
              {groups.map((group) => {
                const isOpen = Boolean(groupState[group.id])
                const isActiveGroup = activeGroup === group.id
                if (compactNav) {
                  return (
                    <button
                      key={group.id}
                      type="button"
                      className={'erp-nav-group-head ' + (isActiveGroup ? 'is-active' : '')}
                      title={group.label}
                      aria-label={group.label}
                      onClick={() => selectGroupWhenCollapsed(group.id)}
                      style={{ marginBottom: 4 }}
                    >
                      <Icon name={group.icon} size={16} />
                    </button>
                  )
                }
                if (group.page && !group.items.length) {
                  return (
                    <div className="erp-nav-group" key={group.id}>
                      <button
                        type="button"
                        className={'erp-nav-group-head is-single ' + (page === group.page ? 'is-active' : '')}
                        onClick={() => navigate(group.page)}
                        title={group.label}
                      >
                        <Icon name={group.icon} size={15} />
                        <span className="erp-nav-label">{group.label}</span>
                      </button>
                    </div>
                  )
                }
                return (
                  <div className="erp-nav-group" key={group.id}>
                    <button
                      type="button"
                      className={'erp-nav-group-head ' + (isOpen ? 'is-open' : '') + ' ' + (isActiveGroup ? 'is-active' : '')}
                      onClick={() => toggleGroup(group.id)}
                    >
                      <Icon name={group.icon} size={15} />
                      <span className="erp-nav-label">{group.label}</span>
                      <Icon name="chevron-right" size={12} className="erp-chev" />
                    </button>
                    {isOpen ? (
                      <div className="erp-nav-items">
                        {group.items.map((item, index) => {
                          const previous = index > 0 ? group.items[index - 1] : null
                          return (
                            <React.Fragment key={item.id}>
                              {item.section && (!previous || previous.section !== item.section) ? (
                                <div className="erp-nav-section">{item.section}</div>
                              ) : null}
                              <button
                                type="button"
                                className={'erp-nav-item ' + (page === item.id ? 'is-active' : '')}
                                title={item.label}
                                onClick={() => navigate(item.id)}
                              >
                                <span className="erp-nav-label">{item.label}</span>
                              </button>
                            </React.Fragment>
                          )
                        })}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
            <div className="erp-nav-foot">
              <button type="button" className="erp-nav-collapse" onClick={toggleNav}>
                <Icon name={compactNav ? 'chevron-right' : 'chevrons-left'} size={13} />
                <span>{compactNav ? '展开菜单' : '收起菜单'}</span>
              </button>
            </div>
          </nav>

          <main className="erp-main">
            <div className="erp-tabbar-shell">
            <div className="erp-tabbar" role="tablist" aria-label="打开的页面" ref={tabbarRef} onWheel={(event) => { const node = event.currentTarget; if (node && node.scrollWidth > node.clientWidth) node.scrollLeft += event.deltaY + event.deltaX }}>
              {(Array.isArray(openTabs) ? openTabs : []).filter((item) => PAGES[item]).map((tabId) => {
                const tabInfo = PAGES[tabId]
                const active = page === tabId
                return (
                  <div
                    key={tabId}
                    role="tab"
                    aria-selected={active}
                    tabIndex={0}
                    className={'erp-tabbar-item ' + (active ? 'is-active' : '')}
                    onClick={() => navigate(tabId)}
                    onContextMenu={(event) => { event.preventDefault(); openTabMenuAt(tabId, event.clientX, event.clientY) }}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate(tabId) } }}
                  >
                    <Icon name={tabInfo.icon || 'grid'} size={12} />
                    <span>{tabInfo.label}</span>
                    {tabId !== DEFAULT_PAGE ? (
                      <button
                        type="button"
                        className="erp-tabbar-close"
                        aria-label={'关闭 ' + tabInfo.label}
                        title={'关闭 ' + tabInfo.label}
                        onClick={(event) => { event.stopPropagation(); closeTab(tabId) }}
                      >
                        <Icon name="x" size={10} />
                      </button>
                    ) : null}
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              className="erp-tabbar-more"
              title="页签操作"
              aria-label="页签操作"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                openTabMenuAt(page, rect.right - 8, rect.bottom + 6)
              }}
            >
              <Icon name="more-horizontal" size={15} />
            </button>
            </div>
            <div className="erp-main-scroll" ref={mainRef}>
              <div className="erp-main-inner">
                {PageComponent ? <div data-page={page}><PageComponent /></div> : (
                  <div className="erp-empty">
                    <b>页面不存在</b>
                    <p>请从左侧菜单选择功能。</p>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>

        {tabMenu ? (
          <div
            ref={tabMenuRef}
            className="erp-tab-menu"
            style={{ left: tabMenu.x, top: tabMenu.y }}
            role="menu"
            aria-label="页签操作"
          >
            {(() => {
              const tabs = (Array.isArray(openTabs) ? openTabs : []).filter((id) => PAGES[id])
              const index = tabs.indexOf(tabMenu.tabId)
              const businessCount = tabs.filter((id) => id !== DEFAULT_PAGE).length
              const leftCount = index > 0 ? tabs.slice(1, index).length : 0
              const rightCount = index >= 0 ? tabs.slice(index + 1).length : 0
              const items = [
                { key: 'current', label: '关闭当前', disabled: tabMenu.tabId === DEFAULT_PAGE },
                { key: 'others', label: '关闭其他', disabled: businessCount === 0 },
                { key: 'left', label: '关闭左侧', disabled: leftCount === 0 },
                { key: 'right', label: '关闭右侧', disabled: rightCount === 0 },
                { key: 'all', label: '关闭全部', disabled: businessCount === 0 },
              ]
              return items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  className="erp-tab-menu-item"
                  disabled={item.disabled}
                  onClick={() => closeTabs(item.key, tabMenu.tabId)}
                >
                  {item.label}
                  {item.key === 'all' && businessCount ? <span className="erp-tab-menu-hint">保留工作台</span> : null}
                </button>
              ))
            })()}
          </div>
        ) : null}
        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} onNavigate={navigate} />
        <ToastHost toasts={toasts} />
        <ConfirmDialog
          open={Boolean(confirmState)}
          title={confirmState ? confirmState.options.title : ''}
          description={confirmState ? (confirmState.options.description || confirmState.options.message || '') : ''}
          confirmText={confirmState ? confirmState.options.confirmText : '确认'}
          cancelText={confirmState ? confirmState.options.cancelText : '取消'}
          danger={confirmState ? confirmState.options.danger : false}
          onCancel={() => { if (confirmState) { confirmState.resolve(false); setConfirmState(null) } }}
          onConfirm={() => { if (confirmState) { confirmState.resolve(true); setConfirmState(null) } }}
        />
        <ChangePasswordDialog
          open={changePasswordOpen}
          onClose={() => setChangePasswordOpen(false)}
          onDone={() => toast('密码已修改，下次登录请使用新密码', 'success')}
        />
      </div>
    </ErpContext.Provider>
  )
}

export default ErpShell
