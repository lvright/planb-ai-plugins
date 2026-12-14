/**
 * PCB 工作台的 /pcb/api 回环客户端。
 *
 * 宿主半部的路由由兼容层映射到本机回环服务，页面刚挂载时可能还没就绪，
 * 所以每次请求前先等 ping 握手成功；握手结果在整个页面生命周期内复用。
 */
import { dirOfPath } from './util.js'

export const BASE = '/pcb/api'

const PING_TIMEOUT_MS = 9000
const PING_INTERVAL_MS = 320

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let handshake = null

/** 把任意异常收敛成可读中文，避免把 undefined / [object Object] 直接展示给用户。 */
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
    let lastError = null
    let lastStatus = 0
    while (Date.now() - started < timeout) {
      try {
        const response = await fetch(BASE + '/ping', {
          headers: { accept: 'application/json' },
          cache: 'no-store'
        })
        lastStatus = response.status
        if (response.ok) {
          let data = null
          try {
            data = await response.json()
          } catch (error) {
            data = null
          }
          if (data && data.ok) return data
          lastError = new Error('宿主 PCB 服务返回了异常响应')
        } else {
          lastError = new Error('宿主 PCB 服务暂不可用（HTTP ' + response.status + '）')
        }
      } catch (error) {
        lastError = new Error('无法连接宿主 PCB 服务：' + describeError(error))
      }
      await sleep(PING_INTERVAL_MS)
    }
    const seconds = Math.round(timeout / 1000)
    const status = lastStatus ? '（最近状态码 ' + lastStatus + '）' : ''
    const reason = lastError ? '：' + lastError.message : ''
    throw new Error('宿主半部在 ' + seconds + ' 秒内未就绪' + status + reason + '。请确认插件宿主半部已启用后重试。')
  })()
  handshake.catch(() => {
    // 握手失败后允许下一次调用重新尝试，避免一次网络抖动把页面永久锁死。
    handshake = null
  })
  return handshake
}

export function resetHost() {
  handshake = null
}

async function request(path, options = {}) {
  await waitHost()
  const method = options.method || 'GET'
  const init = { method, headers: { accept: 'application/json' }, cache: 'no-store' }
  if (options.body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }
  let response = null
  try {
    response = await fetch(BASE + path, init)
  } catch (error) {
    throw new Error('请求宿主 PCB 服务失败：' + describeError(error))
  }
  let data = null
  try {
    data = await response.json()
  } catch (error) {
    data = null
  }
  if (!response.ok || !data || data.ok === false) {
    const message = data && typeof data.error === 'string' && data.error
      ? data.error
      : '请求失败（HTTP ' + response.status + '）'
    throw new Error(message)
  }
  return data
}

function requireText(value, message) {
  const text = String(value || '').trim()
  if (!text) throw new Error(message)
  return text
}

function workspaceParam(projectPath, workspace) {
  const root = String(workspace || '').trim()
  return root || dirOfPath(projectPath)
}

/** 扫描工作区里的原生工程；返回 { workspace, projects }。 */
export async function projects(workspace) {
  const root = requireText(workspace, '缺少工作区路径，无法扫描工程。')
  const data = await request('/projects?workspace=' + encodeURIComponent(root))
  return { workspace: data.workspace || root, projects: Array.isArray(data.projects) ? data.projects : [] }
}

/** 解析单个工程；返回 PcbProjectModel。没有工作区时退回工程所在目录，便于手动输入绝对路径。 */
export async function project(projectPath, workspace) {
  const target = requireText(projectPath, '缺少工程路径。')
  const root = workspaceParam(target, workspace)
  const params = ['path=' + encodeURIComponent(target)]
  if (root) params.push('workspace=' + encodeURIComponent(root))
  const data = await request('/project?' + params.join('&'))
  if (!data || !data.model) throw new Error('宿主没有返回工程数据，请检查工程文件是否可读。')
  return data.model
}

/** 按输入参数重新估算报价；返回 quote 对象。 */
export async function quote(projectPath, inputs, workspace) {
  const target = requireText(projectPath, '缺少工程路径，无法估算报价。')
  const root = workspaceParam(target, workspace)
  const payload = {
    path: target,
    inputs: inputs && typeof inputs === 'object' ? inputs : {}
  }
  if (root) payload.workspace = root
  const data = await request('/quote', { method: 'POST', body: payload })
  if (!data || !data.quote) throw new Error('宿主没有返回报价数据，请稍后重试。')
  return data.quote
}

/** 读取仿真页的静态信息（节点、端子、ngspice、跳过器件、网表预览）。 */
export async function simInfo(projectPath, workspace) {
  const target = requireText(projectPath, '缺少工程路径，无法仿真。')
  const root = workspaceParam(target, workspace)
  const params = ['path=' + encodeURIComponent(target)]
  if (root) params.push('workspace=' + encodeURIComponent(root))
  const data = await request('/sim-info?' + params.join('&'))
  if (!data || !data.info) throw new Error('宿主没有返回仿真信息。')
  return data.info
}

/** 运行一次仿真；返回 { plot, netlist, unsupported, files, ... }。 */
export async function simulate(projectPath, workspace, payload) {
  const target = requireText(projectPath, '缺少工程路径，无法仿真。')
  const root = workspaceParam(target, workspace)
  const body = { path: target, ...(payload && typeof payload === 'object' ? payload : {}) }
  if (root) body.workspace = root
  const data = await request('/simulate', { method: 'POST', body })
  if (!data || !data.result) throw new Error('宿主没有返回仿真结果。')
  return data.result
}

/** 导入厂商 SPICE 模型（.lib/.mod/.subckt），返回最新模型库。 */
export async function importSimModel(projectPath, workspace, filename, content) {
  const target = requireText(projectPath, '缺少工程路径，无法导入模型。')
  const root = workspaceParam(target, workspace)
  const body = { path: target, filename: String(filename || 'model.lib'), content: String(content || '') }
  if (root) body.workspace = root
  const data = await request('/sim-model-import', { method: 'POST', body })
  return { models: Array.isArray(data.models) ? data.models : [], bindings: data.bindings || {} }
}

/** 删除工程里的模型文件。 */
export async function deleteSimModel(projectPath, workspace, filename) {
  const target = requireText(projectPath, '缺少工程路径，无法删除模型。')
  const root = workspaceParam(target, workspace)
  const body = { path: target, filename: String(filename || '') }
  if (root) body.workspace = root
  const data = await request('/sim-model-delete', { method: 'POST', body })
  return { models: Array.isArray(data.models) ? data.models : [], bindings: data.bindings || {} }
}

export const api = { projects, project, quote, simInfo, simulate, importSimModel, deleteSimModel, waitHost, resetHost, describeError }
export default api
