/**
 * 插件页与右侧预览之外的回环 HTTP 接口。
 *
 * 只暴露参考库检索、参考 SVG、工作区项目摘要与环境状态；不提供任意文件读写。
 * 路由由宿主注入的 ping 脚本映射到当前插件回环地址，页面使用 /logo/api/* 相对路径。
 */
import fs from 'node:fs'
import path from 'node:path'
import { collectEnvironment } from './tools.js'
import { listOptions, readSvgFile, searchCatalog } from './library.js'
import { LIBRARY_SVG_DIR, errorMessage, InputError, isInside, resolveDefaultWorkspace, safeName, toPosix } from './runner.js'
import { summarizeScene } from './scene.js'

const MAX_BODY_BYTES = 512 * 1024
const MAX_PROJECTS = 24
const MAX_THUMB_BYTES = 64 * 1024

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body, 'utf8'),
  })
  res.end(body)
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'content-type': contentType,
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text, 'utf8'),
  })
  res.end(text)
}

function requestUrl(req) {
  return new URL(req.url || '/', 'http://127.0.0.1')
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new InputError('请求内容过大。'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', (error) => reject(error))
  })
}

async function readJsonBody(req) {
  const raw = await readBody(req)
  if (!raw.trim()) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    throw new InputError('请求体不是有效的 JSON。')
  }
}

function workspaceParam(ctx, raw) {
  const value = String(raw || '').trim()
  if (!value) return resolveDefaultWorkspace(ctx)
  const abs = path.resolve(value.replace(/^~(?=$|\/|\\)/, process.env.HOME || ''))
  let stat
  try {
    stat = fs.statSync(abs)
  } catch {
    throw new InputError('工作区不存在：' + value)
  }
  if (!stat.isDirectory()) throw new InputError('工作区不是目录：' + value)
  return abs
}

function outputSubdirOf(config) {
  return safeName(config && config.outputSubdir, 'logo-design', 48)
}

function summarizeProjectFile(workspace, file) {
  try {
    const stat = fs.statSync(file)
    if (!stat.isFile() || stat.size > 1.8 * 1024 * 1024) return null
    const scene = JSON.parse(fs.readFileSync(file, 'utf8'))
    const summary = summarizeScene(scene)
    if (!summary) return null
    const thumb = summary.thumbSvg && Buffer.byteLength(summary.thumbSvg, 'utf8') <= MAX_THUMB_BYTES ? summary.thumbSvg : ''
    return {
      name: summary.name,
      title: summary.title,
      stage: summary.stage,
      stageLabel: summary.stageLabel,
      generatedAt: summary.generatedAt,
      updatedAt: Math.round(stat.mtimeMs),
      conceptCount: summary.conceptCount,
      artifactCount: summary.artifactCount,
      palette: summary.palette,
      thumbSvg: thumb,
      fileName: path.basename(file),
      path: file,
      relativePath: toPosix(path.relative(workspace, file)),
    }
  } catch {
    return null
  }
}

export function createApi({ ctx, config, logger } = {}) {
  const log = logger || { warn() {}, info() {} }

  async function status(req, res) {
    if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: '仅支持 GET。' })
    const url = requestUrl(req)
    let workspace = ''
    try {
      workspace = workspaceParam(ctx, url.searchParams.get('workspace') || '')
    } catch {
      workspace = resolveDefaultWorkspace(ctx)
    }
    const env = await collectEnvironment(ctx, config, log, workspace)
    let options
    try {
      options = listOptions()
    } catch (error) {
      throw new Error('参考库索引读取失败：' + errorMessage(error))
    }
    sendJson(res, 200, {
      ok: true,
      plugin: env.plugin,
      python: env.python,
      backends: env.backends,
      backendError: env.backendError,
      library: options,
      vision: env.vision,
      workspace: env.workspace,
      outputSubdir: env.outputSubdir,
      defaultProjectDir: env.defaultProjectDir,
    })
  }

  async function library(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') return sendJson(res, 405, { ok: false, error: '仅支持 GET 或 POST。' })
    const url = requestUrl(req)
    const input = req.method === 'POST' ? await readJsonBody(req) : {
      query: url.searchParams.get('query') || url.searchParams.get('q') || '',
      type: url.searchParams.get('type') || '',
      industry: url.searchParams.get('industry') || '',
      color: url.searchParams.get('color') || '',
      aspect: url.searchParams.get('aspect') || '',
      technique: url.searchParams.get('technique') || '',
      mood: url.searchParams.get('mood') || '',
      subject: url.searchParams.get('subject') || '',
      exemplary: url.searchParams.get('exemplary') === '1' || url.searchParams.get('exemplary') === 'true',
      page: url.searchParams.get('page') || 0,
      pageSize: url.searchParams.get('pageSize') || 24,
    }
    const result = searchCatalog(input)
    sendJson(res, 200, {
      ok: true,
      ...result,
      rows: result.rows.map((row) => ({ ...row, previewPath: path.join(LIBRARY_SVG_DIR, row.file) })),
    })
  }

  async function svg(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { ok: false, error: '仅支持 GET。' })
    const url = requestUrl(req)
    const file = url.searchParams.get('file') || ''
    const hit = readSvgFile(file)
    if (!hit) return sendText(res, 404, '参考库中不存在该 SVG。', 'text/plain; charset=utf-8')
    res.writeHead(200, {
      'content-type': hit.contentType,
      'cache-control': 'public, max-age=86400',
      'content-length': hit.buffer.length,
      'x-content-type-options': 'nosniff',
    })
    if (req.method === 'HEAD') res.end()
    else res.end(hit.buffer)
  }

  async function projects(req, res) {
    if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: '仅支持 GET。' })
    const url = requestUrl(req)
    const workspace = workspaceParam(ctx, url.searchParams.get('workspace') || '')
    const outputSubdir = outputSubdirOf(config)
    const base = path.join(workspace, outputSubdir)
    const projects = []
    if (isInside(workspace, base) && fs.existsSync(base)) {
      let entries = []
      try {
        entries = fs.readdirSync(base, { withFileTypes: true })
      } catch {
        entries = []
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const dir = path.join(base, entry.name)
        let files = []
        try {
          files = fs.readdirSync(dir).filter((name) => name.toLowerCase().endsWith('.logo')).sort()
        } catch {
          files = []
        }
        for (const fileName of files) {
          const summary = summarizeProjectFile(workspace, path.join(dir, fileName))
          if (summary) projects.push(summary)
        }
      }
    }
    projects.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name))
    sendJson(res, 200, { ok: true, workspace, outputSubdir, projects: projects.slice(0, MAX_PROJECTS) })
  }

  function ping(req, res) {
    return sendText(res, 200, 'window.__PLANB_LOGO_BOOT__=Date.now();', 'application/javascript; charset=utf-8')
  }

  function guarded(handler, name) {
    return async (req, res) => {
      try {
        await handler(req, res)
      } catch (error) {
        const message = errorMessage(error)
        if (!(error instanceof InputError)) log.warn('Logo 设计 API ' + name + ' 失败：' + message)
        if (!res.headersSent) sendJson(res, error instanceof InputError ? 400 : 500, { ok: false, error: message })
        else {
          try { res.end() } catch { /* 响应可能已关闭 */ }
        }
      }
    }
  }

  return {
    ping: guarded(ping, 'ping'),
    status: guarded(status, 'status'),
    library: guarded(library, 'library'),
    svg: guarded(svg, 'svg'),
    projects: guarded(projects, 'projects'),
  }
}

export const API_ROUTES = {
  '/logo/api/ping.js': 'ping',
  '/logo/api/status': 'status',
  '/logo/api/library': 'library',
  '/logo/api/library/svg': 'svg',
  '/logo/api/projects': 'projects',
}
