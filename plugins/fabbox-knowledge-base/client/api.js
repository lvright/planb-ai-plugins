const BASE = '/kb/api'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let handshake = null

/** 渲染层通过 loopback 映射访问宿主；映射由宿主注入的 ping.js 建立，所以这里要等。 */
export function waitHost(timeout = 9000) {
  if (handshake) return handshake
  handshake = (async () => {
    const started = Date.now()
    let lastError = null
    while (Date.now() - started < timeout) {
      try {
        const response = await fetch(BASE + '/state', { headers: { accept: 'application/json' } })
        if (response.ok) {
          const data = await response.json()
          if (data && data.ok) return data
        }
        lastError = new Error('HTTP ' + response.status)
      } catch (error) {
        lastError = error
      }
      await sleep(320)
    }
    throw lastError || new Error('宿主半部未就绪')
  })()
  return handshake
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
    const bridge = typeof window !== 'undefined' ? window.__FABBOX__ : null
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
    const bridge = typeof window !== 'undefined' ? window.__FABBOX__ : null
    const store = bridge && bridge.useApp && typeof bridge.useApp.getState === 'function' ? bridge.useApp.getState() : null
    if (!store || typeof store.openPreviewDocument !== 'function') return false
    await store.openPreviewDocument(absPath)
    return true
  } catch {
    return false
  }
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
