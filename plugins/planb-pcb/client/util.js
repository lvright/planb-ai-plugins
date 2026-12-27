/**
 * PCB 工作台的纯函数工具：数值/尺寸格式化、路径判断、图元包围盒与 CSV 下载。
 */

export function clamp(value, min, max) {
  const n = Number(value)
  const low = Number(min)
  const high = Number(max)
  if (!Number.isFinite(n)) return low
  if (n < low) return low
  if (n > high) return high
  return n
}

export function toNumber(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

/** 千分位数字；digits 控制小数位，非数字统一显示为破折号。 */
export function fmtNumber(value, digits = 0) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return '—'
  const fixed = Math.max(0, Math.min(4, Math.round(digits)))
  try {
    return n.toLocaleString('zh-CN', { minimumFractionDigits: fixed, maximumFractionDigits: fixed })
  } catch (error) {
    return fixed > 0 ? n.toFixed(fixed) : String(Math.round(n))
  }
}

// 布线许可只取源板和当前工程的核对结果。草稿本身有冲突时仍要允许撤销和修改。
export function routingStatus(model, { erc = {}, nets = {}, parts = {} } = {}) {
  const checks = model?.checks || {}
  const issues = checks.items || []
  const summary = checks.summary || {}
  const electrical = erc.report?.summary || checks.erc
  const builtin = (erc.report || checks.erc)?.native === false
  const ercTitle = builtin ? '内置检查' : 'ERC'
  const ercCount = (electrical?.error || 0) + (electrical?.warn || 0)
  const status = (view, text, tone, blocked = false) => ({ view, text, tone, blocked, ercCount })
  if (erc.loading) return status('erc', '电气检查中', 'idle', true)
  if (parts.loading || nets.loading) return status('sync', '图板核对中', 'idle', true)
  if (erc.error) return status('erc', 'ERC 未完成', 'warn', true)
  if (electrical?.error) return status('erc', ercTitle + ' ' + fmtNumber(electrical.error) + ' 错误', 'error', true)
  const unassigned = (model?.pcb?.items || []).filter((item) =>
    item.t === 'pad' && item.plated !== false && !String(item.net || '').trim()).length
  if (unassigned) return status('checks', fmtNumber(unassigned) + ' 个焊盘无网络', 'error', true)
  if (checks.drc?.parity || issues.some((row) => row.rule === 'kicad-drc:schematic_parity')) {
    return status('checks', '图板不一致', 'error', true)
  }
  if (nets.report?.changes?.length || nets.report?.blockers?.length || parts.report?.pins?.length ||
      parts.report?.rows?.some((row) => row.issue || row.editable)) {
    return status('sync', '图板待核对', 'error', true)
  }
  if (summary.error) {
    const opens = issues.filter((row) => row.level === 'error' &&
      (row.rule === 'net-open' || row.rule === 'kicad-drc:unconnected_items')).length
    return status('checks', '检查 ' + fmtNumber(summary.error) + ' 错误', 'error', opens !== summary.error)
  }
  if (parts.error || nets.error) return status('sync', '图板核对未完成', 'warn')
  if (electrical?.warn) return status('erc', ercTitle + ' ' + fmtNumber(electrical.warn) + ' 警告', 'warn')
  if (summary.warn) return status('checks', '检查 ' + fmtNumber(summary.warn) + ' 警告', 'warn')
  if (builtin) return status('erc', '原生 ERC 未执行', 'warn')
  if (model?.project?.nativeRevision && !electrical) return status('erc', 'ERC 待检查', 'idle')
  return status('checks', '源文件检查 0 错误', 'ok')
}

export function fmtMm(value, digits = 2) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return fmtNumber(n, digits) + ' mm'
}

export function fmtArea(areaMm2) {
  const n = Number(areaMm2)
  if (!Number.isFinite(n) || n < 0) return '—'
  if (n >= 1e6) return fmtNumber(n / 1e6, 2) + ' m²'
  if (n >= 10000) return fmtNumber(n / 100, 1) + ' cm²'
  return fmtNumber(n, 0) + ' mm²'
}

export function fmtBytes(size) {
  const n = Number(size)
  if (!Number.isFinite(n) || n < 0) return '—'
  if (n >= 1024 * 1024) return fmtNumber(n / (1024 * 1024), 1) + ' MB'
  if (n >= 1024) return fmtNumber(n / 1024, 1) + ' KB'
  return fmtNumber(n, 0) + ' B'
}

export function fmtDateTime(ms) {
  const value = Number(ms)
  if (!Number.isFinite(value) || value <= 0) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const pad = (n) => (n < 10 ? '0' + n : String(n))
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

export function fmtMoney(amount, currency = 'CNY') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  const code = String(currency || 'CNY').toUpperCase()
  const symbol = code === 'USD' ? '$' : code === 'CNY' ? '¥' : ''
  return (symbol ? symbol : code + ' ') + fmtNumber(n, 2)
}

export function fmtPercent(value, digits = 0) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return fmtNumber(n, digits) + '%'
}

export function baseName(filePath) {
  const text = String(filePath || '')
  const parts = text.split(/[\\/]/).filter((part) => part !== '')
  return parts.length > 0 ? parts[parts.length - 1] : ''
}

export function dirOfPath(filePath) {
  const text = String(filePath || '').trim()
  if (!text) return ''
  const index = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'))
  if (index <= 0) return ''
  return text.slice(0, index)
}

export function isAbsolutePath(filePath) {
  const text = String(filePath || '').trim()
  if (!text) return false
  return text.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(text) || /^\\\\/.test(text)
}

function normalizePath(filePath) {
  return String(filePath || '').trim().replace(/\\/g, '/').replace(/\/+$/, '')
}

/** 判断 child 是否等于 parent 或位于其下；仅做字符串归一化，不解析符号链接。 */
export function isPathInside(childPath, parentPath) {
  const child = normalizePath(childPath)
  const parent = normalizePath(parentPath)
  if (!child || !parent) return false
  return child === parent || child.indexOf(parent + '/') === 0
}

export function safeFileName(name, fallback = '电路板') {
  const text = String(name || '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 80)
}

/** 汇总图元的毫米包围盒；数据缺 bbox 时用它兜底适配视图。 */
export function bboxOfItems(items) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const put = (x, y) => {
    const nx = Number(x)
    const ny = Number(y)
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return
    if (nx < minX) minX = nx
    if (ny < minY) minY = ny
    if (nx > maxX) maxX = nx
    if (ny > maxY) maxY = ny
  }
  const putRect = (x, y, w, h) => {
    const nx = Number(x)
    const ny = Number(y)
    const nw = Math.abs(Number(w) || 0)
    const nh = Math.abs(Number(h) || 0)
    put(nx, ny)
    put(nx + nw, ny + nh)
  }
  const putPoints = (points) => {
    if (!Array.isArray(points)) return
    for (const point of points) {
      if (Array.isArray(point)) put(point[0], point[1])
      else if (point && typeof point === 'object') put(point.x, point.y)
    }
  }
  const list = Array.isArray(items) ? items : []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    switch (item.t) {
      case 'line':
        put(item.x1, item.y1)
        put(item.x2, item.y2)
        break
      case 'rect':
      case 'sheet':
        putRect(item.x, item.y, item.w, item.h)
        break
      case 'circle': {
        const cx = Number(item.cx ?? item.x)
        const cy = Number(item.cy ?? item.y)
        const r = Math.abs(Number(item.r) || 0)
        put(cx - r, cy - r)
        put(cx + r, cy + r)
        break
      }
      case 'arc':
        put(item.sx, item.sy)
        put(item.mx, item.my)
        put(item.ex, item.ey)
        break
      case 'poly':
      case 'zone':
        putPoints(item.points)
        break
      case 'pad': {
        const w = Math.abs(Number(item.w) || 0)
        const h = Math.abs(Number(item.h) || 0)
        const cx = Number(item.x)
        const cy = Number(item.y)
        put(cx - w / 2, cy - h / 2)
        put(cx + w / 2, cy + h / 2)
        break
      }
      case 'via': {
        const size = Math.abs(Number(item.size) || 0)
        put(Number(item.x) - size / 2, Number(item.y) - size / 2)
        put(Number(item.x) + size / 2, Number(item.y) + size / 2)
        break
      }
      case 'text':
      case 'label':
      case 'junction':
        put(item.x, item.y)
        break
      case 'pin':
        put(item.x, item.y)
        put(item.x2, item.y2)
        break
      default:
        break
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null
  return { x: minX, y: minY, w: Math.max(maxX - minX, 1), h: Math.max(maxY - minY, 1) }
}

function csvCell(value) {
  const text = value === undefined || value === null ? '' : String(value)
  if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"'
  return text
}

export function toCsv(rows) {
  const list = Array.isArray(rows) ? rows : []
  return list.map((row) => (Array.isArray(row) ? row.map(csvCell).join(',') : csvCell(row))).join('\r\n')
}

/**
 * 用 Blob + 对象 URL 触发下载。桌面端是 Chromium，点击游离的 a 标签即可，
 * 因此不往页面里塞任何常驻节点。
 */
export function downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
  try {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') return false
    const blob = new Blob([text], { type: mime })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = String(filename || '下载文件.txt')
    link.rel = 'noopener'
    link.style.display = 'none'
    link.click()
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url)
      } catch (error) {
        // 对象 URL 释放失败不影响已触发的下载。
      }
    }, 800)
    return true
  } catch (error) {
    return false
  }
}

export function downloadCsv(filename, rows) {
  return downloadText(filename, '\ufeff' + toCsv(rows), 'text/csv;charset=utf-8')
}
