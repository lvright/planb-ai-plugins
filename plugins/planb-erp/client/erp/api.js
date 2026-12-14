/**
 * ERP 回环 API 客户端。
 *
 * 渲染层会把 /erp/ 开头的 fetch 重写到宿主回环端口；宿主插件刚启用时页面
 * 可能先挂载，所以首次请求前先 ping 握手。错误信息统一取宿主返回的中文原因。
 *
 * 除通用 get/post/put/del 外，api 对象上附带了少量高频封装（bootstrap、dashboard），
 * 页面作者优先使用 ../hooks.js 的 useQuery。
 */
export const BASE = '/erp/api'

const PING_TIMEOUT_MS = 9000
const PING_INTERVAL_MS = 300

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let handshake = null

export function describeError(error) {
  if (error === undefined || error === null) return '未知错误'
  if (typeof error === 'string') return error.trim() || '未知错误'
  if (typeof error.message === 'string' && error.message.trim()) return error.message.trim()
  return '请求失败，请重试'
}

export function waitHost(timeout = PING_TIMEOUT_MS) {
  if (handshake) return handshake
  handshake = (async () => {
    const started = Date.now()
    let lastStatus = 0
    let lastError = null
    while (Date.now() - started < timeout) {
      try {
        const response = await fetch(BASE + '/ping', { headers: { accept: 'application/json' }, cache: 'no-store' })
        lastStatus = response.status
        if (response.ok) {
          const data = await response.json()
          if (data && data.ok) return data
        }
        lastError = new Error('宿主 ERP 服务返回异常（HTTP ' + response.status + '）')
      } catch (error) {
        lastError = new Error('无法连接宿主 ERP 服务：' + describeError(error))
      }
      await sleep(PING_INTERVAL_MS)
    }
    const seconds = Math.round(timeout / 1000)
    throw new Error('宿主半部在 ' + seconds + ' 秒内未就绪' + (lastStatus ? '（最近状态码 ' + lastStatus + '）' : '') +
      (lastError ? '：' + lastError.message : '') + '。请确认 planb-erp 插件宿主半部已启用。')
  })()
  handshake.catch(() => { handshake = null })
  return handshake
}

export function resetHost() {
  handshake = null
}

function buildUrl(path, params) {
  let query = ''
  if (params && typeof params === 'object') {
    const search = new URLSearchParams()
    for (const key of Object.keys(params)) {
      const value = params[key]
      if (value === undefined || value === null || value === '') continue
      search.set(key, String(value))
    }
    query = search.toString()
  }
  return BASE + (path.startsWith('/') ? path : '/' + path) + (query ? '?' + query : '')
}

export async function request(path, options = {}) {
  await waitHost()
  const method = options.method || 'GET'
  const init = { method, headers: { accept: 'application/json' }, cache: 'no-store' }
  if (options.body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }
  let response = null
  try {
    response = await fetch(buildUrl(path, options.query), init)
  } catch (error) {
    throw new Error('请求宿主 ERP 服务失败：' + describeError(error))
  }
  let data = null
  try { data = await response.json() } catch { data = null }
  if (!response.ok || !data || data.ok === false) {
    const message = data && typeof data.error === 'string' && data.error ? data.error : '请求失败（HTTP ' + response.status + '）'
    throw new Error(message)
  }
  return data
}

export const api = {
  get: (path, params) => request(path, { method: 'GET', query: params }),
  post: (path, body) => request(path, { method: 'POST', body: body || {} }),
  put: (path, body) => request(path, { method: 'PUT', body: body || {} }),
  del: (path, body) => request(path, { method: 'DELETE', body: body || {} }),
  bootstrap: () => request('/bootstrap'),
  dashboard: (period) => request('/dashboard', { query: { period } }),
}

export default api
