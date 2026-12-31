/**
 * 插件页与宿主回环接口、宿主桥的调用封装。
 *
 * 页面只使用 /logo/api/* 相对路径；宿主通过注入的 ping 脚本建立 URL 映射，
 * 因此启动时先等待 ping，再读取状态、参考库与工作区方案。
 */
export const BASE = '/logo/api'
export const PLUGIN_ID = 'planb-logo-design'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let handshake = null

export function resetHost() {
  handshake = null
}

export function waitHost(timeout = 10000) {
  if (handshake) return handshake
  const attempt = (async () => {
    const started = Date.now()
    let lastError = null
    while (Date.now() - started < timeout) {
      try {
        const response = await fetch(BASE + '/ping.js', { cache: 'no-store' })
        const contentType = response.headers.get('content-type') || ''
        const text = await response.text()
        if (response.ok && contentType.includes('javascript') && text.includes('__PLANB_LOGO_BOOT__')) return true
        lastError = new Error(response.ok ? '宿主接口尚未就绪' : 'HTTP ' + response.status)
      } catch (error) {
        lastError = error
      }
      await sleep(320)
    }
    throw lastError || new Error('宿主半部未就绪')
  })()
  handshake = attempt
  attempt.catch(() => { if (handshake === attempt) handshake = null })
  return attempt
}

export async function api(path, options = {}) {
  const { method = 'GET', body } = options
  const init = { method, cache: 'no-store', headers: { accept: 'application/json' } }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(BASE + path, init)
  } catch (error) {
    throw new Error('无法连接 Logo 设计宿主接口：' + (error && error.message ? error.message : String(error)))
  }
  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok || !data || data.ok === false) {
    throw new Error((data && data.error) || ('请求失败（HTTP ' + response.status + '）'))
  }
  return data
}

export function getStatus(workspace) {
  const query = workspace ? '?workspace=' + encodeURIComponent(workspace) : ''
  return api('/status' + query)
}

export function searchLibrary(payload) {
  return api('/library', { method: 'POST', body: payload })
}

export function getProjects(workspace) {
  const query = workspace ? '?workspace=' + encodeURIComponent(workspace) : ''
  return api('/projects' + query)
}

export function librarySvgUrl(file, version = '') {
  return BASE + '/library/svg?file=' + encodeURIComponent(file) + (version ? '&v=' + encodeURIComponent(version) : '')
}

export function bridge() {
  if (typeof window === 'undefined') return null
  return window.__PLANB__ || window.__FABBOX__ || null
}

export function activeWorkspace() {
  try {
    const app = bridge()
    const store = app && app.useApp && typeof app.useApp.getState === 'function' ? app.useApp.getState() : null
    if (!store) return { workspacePath: '', workspaceId: '' }
    const session = store.session
    const workspaces = Array.isArray(store.workspaces) ? store.workspaces : []
    const sessionWsId = session && session.workspaceId ? session.workspaceId : ''
    const workspaceId = sessionWsId || store.activeWorkspaceId || (store.settings && store.settings.defaultWorkspaceId) || (workspaces[0] && workspaces[0].id) || ''
    const workspace = workspaces.find((item) => item && item.id === workspaceId) || workspaces[0] || null
    return { workspacePath: workspace && typeof workspace.path === 'string' ? workspace.path : '', workspaceId: workspaceId || '' }
  } catch {
    return { workspacePath: '', workspaceId: '' }
  }
}

export async function copyText(text) {
  const app = bridge()
  const host = app && app.host
  if (host && typeof host.writeClipboard === 'function') {
    try {
      await host.writeClipboard(text)
      return true
    } catch {
      // 继续尝试浏览器剪贴板。
    }
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 剪贴板不可用由调用方给出提示。
  }
  return false
}

export function toast(text, tone = 'info') {
  try {
    const app = bridge()
    const store = app && app.useApp && typeof app.useApp.getState === 'function' ? app.useApp.getState() : null
    if (store && typeof store.toast === 'function') {
      store.toast(text, tone)
      return true
    }
  } catch {
    // 宿主提示不可用时静默降级。
  }
  return false
}

export async function openPreview(path) {
  if (!path) return false
  try {
    const app = bridge()
    const store = app && app.useApp && typeof app.useApp.getState === 'function' ? app.useApp.getState() : null
    if (!store || typeof store.openPreviewDocument !== 'function') return false
    await store.openPreviewDocument(path)
    return true
  } catch {
    return false
  }
}

export function openPluginChat(detail = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return false
    window.dispatchEvent(new CustomEvent('planb:plugin-chat', {
      detail: {
        pluginId: PLUGIN_ID,
        paneTitle: 'Logo 设计助手',
        headerHeight: 52,
        presetId: 'standard',
        ...detail,
      },
    }))
    return true
  } catch {
    return false
  }
}

export function seedComposer(text) {
  try {
    const app = bridge()
    const store = app && app.useApp && typeof app.useApp.getState === 'function' ? app.useApp.getState() : null
    if (!store || typeof store.seedComposer !== 'function') return false
    store.seedComposer(text)
    return true
  } catch {
    return false
  }
}
