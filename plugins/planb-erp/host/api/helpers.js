/**
 * API 辅助：统一的 JSON 响应、请求体解析与参数读取。
 *
 * 路由处理器只返回普通对象，路由器负责写响应；抛出的 Error 会成为 400 错误，
 * 便于业务服务用中文错误信息直接反馈到界面。
 */
import { int, num, text } from '../services/common.js'

const MAX_BODY_BYTES = 4 * 1024 * 1024

export function sendJson(res, status, payload) {
  if (res.headersSent) return
  const body = JSON.stringify(payload === undefined ? null : payload)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(body)
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('请求体过大（上限 4 MB）。'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      const raw = Buffer.concat(chunks).toString('utf8')
      try {
        const parsed = JSON.parse(raw)
        resolve(parsed && typeof parsed === 'object' ? parsed : {})
      } catch {
        reject(new Error('请求体不是合法 JSON。'))
      }
    })
    req.on('error', reject)
  })
}

export function queryText(query, name, fallback = '') {
  const value = query && typeof query.get === 'function' ? query.get(name) : ''
  return value === null || value === undefined ? fallback : text(value, fallback)
}

export function queryInt(query, name, fallback = 0) {
  const raw = queryText(query, name, '')
  if (raw === '') return fallback
  return int(raw, fallback)
}

export function queryNum(query, name, fallback = 0) {
  const raw = queryText(query, name, '')
  if (raw === '') return fallback
  return num(raw, fallback)
}

export function bodyText(body, name, fallback = '') {
  return text(body && body[name], fallback)
}

export function bodyNum(body, name, fallback = 0) {
  return num(body && body[name], fallback)
}

export function requireText(value, message) {
  const result = text(value)
  if (!result) throw new Error(message)
  return result
}

export function requireId(value, message) {
  const number = int(value)
  if (!number || number < 1) throw new Error(message)
  return number
}

export function paginationOf(query, defaults = {}) {
  const page = Math.max(1, queryInt(query, 'page', defaults.page || 1))
  const pageSize = Math.min(500, Math.max(1, queryInt(query, 'pageSize', defaults.pageSize || 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}
