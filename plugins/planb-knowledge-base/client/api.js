const BASE = '/kb/api'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let handshake = null

/** 渲染层通过 loopback 映射访问宿主；映射由宿主注入的 ping.js 建立，所以这里要等。 */
export function waitHost(timeout = 9000) {
  if (handshake) return handshake
  const attempt = (async () => {
    const started = Date.now()
    let lastError = null
    while (Date.now() - started < timeout) {
      try {
        const response = await fetch(BASE + '/state', { headers: { accept: 'application/json' } })
        const contentType = response.headers.get('content-type') || ''
        if (response.ok && contentType.includes('json')) {
          const data = await response.json()
          if (data && data.ok) return data
          lastError = new Error('宿主半部返回了无效响应')
        } else if (response.ok) {
          // URL 映射还没就绪时，相对路径会落到应用自己的页面路由并返回 HTML。
          // 把它和真正的接口错误分开，不要冒充「JSON 解析失败」。
          lastError = new Error('宿主半部路由尚未就绪（返回的是页面，不是接口数据）')
        } else {
          lastError = new Error('HTTP ' + response.status)
        }
      } catch (error) {
        lastError = error
      }
      await sleep(320)
    }
    throw lastError || new Error('宿主半部未就绪')
  })()
  handshake = attempt
  // 失败时清掉缓存的 Promise，后面的重试（用户点「重试连接」或组件重挂）才会真的发请求。
  attempt.catch(() => { if (handshake === attempt) handshake = null })
  return attempt
}

export function resetHost() {
  handshake = null
}

export async function api(path, options = {}) {
  const { method = 'GET', body } = options
  const init = { method, headers: { accept: 'application/json' } }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const response = await fetch(BASE + path, init)
  let data = null
  try { data = await response.json() } catch { data = null }
  if (!response.ok || !data || data.ok === false) {
    throw new Error((data && data.error) || ('请求失败（HTTP ' + response.status + '）'))
  }
  return data
}

/** 是否运行在包含右侧预览能力的桌面 App 里（浏览器演示环境没有这个桥）。 */
export function appPreviewSupported() {
  try {
    const bridge = typeof window !== 'undefined' ? window.__PLANB__ : null
    const store = bridge && bridge.useApp && typeof bridge.useApp.getState === 'function' ? bridge.useApp.getState() : null
    return Boolean(store && typeof store.openPreviewDocument === 'function')
  } catch {
    return false
  }
}

/** 用 App 自带的右侧预览打开图纸/文档：DXF/STEP/STL/PDF/图片都能交给宿主查看器。 */
export async function openInAppPreview(absPath) {
  if (!absPath) return false
  try {
    const bridge = typeof window !== 'undefined' ? window.__PLANB__ : null
    const store = bridge && bridge.useApp && typeof bridge.useApp.getState === 'function' ? bridge.useApp.getState() : null
    if (!store || typeof store.openPreviewDocument !== 'function') return false
    await store.openPreviewDocument(absPath)
    return true
  } catch {
    return false
  }
}

/** 桌面 App 的原生文件夹选择框（可多选）；浏览器演示环境没有这个桥，返回 []。 */
export async function pickNativeFolders() {
  const bridge = typeof window !== 'undefined' ? window.__PLANB__ : null
  const host = bridge && bridge.host
  const direct = typeof window !== 'undefined' && window.planb && window.planb.files ? window.planb.files.pickFolder : null
  if ((!host || typeof host.pickAttachmentFolders !== 'function') && typeof direct !== 'function') return []
  let picked = []
  try {
    picked = host && typeof host.pickAttachmentFolders === 'function'
      ? await host.pickAttachmentFolders()
      : await direct()
  } catch (error) {
    throw new Error('无法打开文件夹选择窗口：' + ((error && error.message) || String(error)))
  }
  return (Array.isArray(picked) ? picked : [])
    .map((item) => String((item && item.path) || ''))
    .filter(Boolean)
}

export const kb = {
  state: () => api('/state'),
  browse: (dir) => api('/browse' + (dir ? '?path=' + encodeURIComponent(dir) : '')),
  dataset: (id) => api('/dataset?id=' + encodeURIComponent(id)),
  status: (id) => api('/status?id=' + encodeURIComponent(id)),
  file: (datasetId, filePath) => api('/file?dataset=' + encodeURIComponent(datasetId) + '&path=' + encodeURIComponent(filePath)),
  graph: (datasetId) => api('/graph?id=' + encodeURIComponent(datasetId)),
  search: (payload) => api('/search', { method: 'POST', body: payload }),
  chat: (payload) => api('/chat', { method: 'POST', body: payload }),
  create: (payload) => api('/dataset/create', { method: 'POST', body: payload }),
  update: (payload) => api('/dataset/update', { method: 'POST', body: payload }),
  remove: (id) => api('/dataset/delete', { method: 'POST', body: { id } }),
  scan: (id, force) => api('/scan', { method: 'POST', body: { id, force: Boolean(force) } }),
  removeFiles: (id, paths) => api('/files/remove', { method: 'POST', body: { id, paths } }),
  renameFile: (id, filePath, name) => api('/files/rename', { method: 'POST', body: { id, path: filePath, name } }),
  llm: () => api('/llm'),
  groups: (id) => api('/groups?id=' + encodeURIComponent(id)),
  createGroup: (id, parent, name) => api('/groups/create', { method: 'POST', body: { id, parent, name } }),
  /** 缩略图/预览图走宿主 loopback 的 <img src>，由 web-apps 的 URL 重写接管。 */
  thumbUrl: (id, filePath) => BASE + '/thumb?dataset=' + encodeURIComponent(id) + '&path=' + encodeURIComponent(filePath),
  previewUrl: (id, filePath) => BASE + '/preview?dataset=' + encodeURIComponent(id) + '&path=' + encodeURIComponent(filePath),
}
