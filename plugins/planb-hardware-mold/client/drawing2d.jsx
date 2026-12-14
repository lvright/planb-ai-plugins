/**
 * 2D 图纸页签：下拉选择图幅、内嵌 SVG、50–200% 缩放与滚动。
 *
 * SVG 来自 .hmold 方案（宿主生成），属于外部输入：注入前先剔除 script / on* 事件 /
 * foreignObject / iframe 与 javascript: 链接。浏览器环境用 DOMParser 逐节点清洗，
 * 无 DOM 环境（构建自检）退回字符串清洗，两条路径都保证只输出 <svg> 根节点。
 */
import React, { useMemo, useState } from 'react'
import { formatMm } from './decode.js'

const MIN_ZOOM = 50
const MAX_ZOOM = 200
const ZOOM_STEP = 10
const DANGEROUS_TAGS = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta']

function isSafeHref(value) {
  const href = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (href === '') return false
  return href.startsWith('#') || href.startsWith('data:image/')
}

function stripDangerousTags(source) {
  let text = source
  for (const tag of DANGEROUS_TAGS) {
    const paired = new RegExp('<\\s*' + tag + '\\b[\\s\\S]*?<\\s*/\\s*' + tag + '\\s*>', 'gi')
    const single = new RegExp('<\\s*' + tag + '\\b[^>]*?/?\\s*>', 'gi')
    text = text.replace(paired, '').replace(single, '')
  }
  return text
}

function stripDangerousAttributes(source) {
  return source
    .replace(/\son[a-zA-Z]+\s*=\s*"[^"]*"/g, '')
    .replace(/\son[a-zA-Z]+\s*=\s*'[^']*'/g, '')
    .replace(/\son[a-zA-Z]+\s*=\s*[^\s>]+/g, '')
    .replace(/\s(href|xlink:href)\s*=\s*"\s*javascript:[^"]*"/gi, '')
    .replace(/\s(href|xlink:href)\s*=\s*'\s*javascript:[^']*'/gi, '')
    .replace(/\sstyle\s*=\s*"[^"]*(javascript:|expression\s*\()[^"]*"/gi, '')
}

/** 字符串清洗：无 DOM 环境下的兜底，也用于先缩小 DOM 解析的攻击面。 */
function sanitizeSvgText(source) {
  if (typeof source !== 'string') return ''
  let text = source.trim()
  if (!text) return ''
  text = text.replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!--[\s\S]*?-->/g, '').trim()
  if (!/^<svg[\s>]/i.test(text)) return ''
  text = stripDangerousTags(text)
  text = stripDangerousAttributes(text)
  // 只保留第一个 <svg> 根节点到最后一个 </svg> 之间的内容，避免拼接出第二个根。
  const end = text.toLowerCase().lastIndexOf('</svg>')
  if (end === -1) return ''
  return text.slice(0, end + 6).trim()
}

function sanitizeWithDom(source, fallback) {
  const parser = new DOMParser()
  const parsed = parser.parseFromString(source, 'image/svg+xml')
  const root = parsed.documentElement
  if (!root || (root.tagName || '').toLowerCase() !== 'svg') return ''
  const errors = parsed.getElementsByTagName('parsererror')
  if (errors.length > 0) return ''
  const elements = Array.from(parsed.getElementsByTagName('*'))
  const removals = []
  for (const element of elements) {
    const tag = (element.tagName || '').toLowerCase()
    if (DANGEROUS_TAGS.includes(tag)) {
      removals.push(element)
      continue
    }
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase()
      if (name.startsWith('on')) {
        element.removeAttribute(attribute.name)
        continue
      }
      if (name === 'href' || name === 'xlink:href') {
        if (!isSafeHref(attribute.value)) element.removeAttribute(attribute.name)
        continue
      }
      if (name === 'style' && /(javascript:|expression\s*\()/i.test(attribute.value)) {
        element.removeAttribute(attribute.name)
      }
    }
  }
  for (const element of removals) {
    if (element.parentNode) element.parentNode.removeChild(element)
  }
  // 浏览器有 outerHTML；无该属性的 DOM 实现退回 XMLSerializer，再不行保留字符串清洗结果。
  if (typeof root.outerHTML === 'string' && root.outerHTML.trim() !== '') return root.outerHTML
  if (typeof XMLSerializer !== 'undefined') {
    try {
      return new XMLSerializer().serializeToString(root)
    } catch {
      return fallback
    }
  }
  return fallback
}

/**
 * 清洗内嵌 SVG：返回可安全注入的 <svg> 字符串；不合法或含危险内容时返回空串。
 * 这是导出函数，便于宿主与自检脚本直接验证清洗结果。
 */
export function sanitizeSvg(source) {
  const text = sanitizeSvgText(source)
  if (!text) return ''
  if (typeof DOMParser === 'undefined' || typeof document === 'undefined') return text
  try {
    return sanitizeWithDom(text, text)
  } catch {
    return text
  }
}

function EmptyState({ title, desc }) {
  return (
    <div className="fhmold-empty">
      <div className="fhmold-empty-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 9h18M8 5v14" />
        </svg>
      </div>
      <div className="fhmold-empty-title">{title}</div>
      <div className="fhmold-empty-desc">{desc}</div>
    </div>
  )
}

/** 2D 图纸视图：图纸列表来自 .hmold 的 drawings 字段（总装 / 排样 / 板件 / 明细）。 */
export function Drawing2D({ drawings }) {
  const sheets = useMemo(() => (Array.isArray(drawings) ? drawings : []), [drawings])
  const [activeId, setActiveId] = useState('')
  const [zoom, setZoom] = useState(100)
  const active = sheets.find((sheet) => sheet.id === activeId) || sheets[0] || null
  const safeSvg = useMemo(() => (active ? sanitizeSvg(active.svg) : ''), [active])

  if (sheets.length === 0) {
    return <EmptyState title="方案未包含 2D 图纸" desc="方案 JSON 的 drawings 字段为空；生成方案时打开 build2d 选项后可查看模具总装图、排样图、凸模固定板/凹模板与零件明细。" />
  }

  const setZoomClamped = (next) => setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next)))

  return (
    <div className="fhmold-drawing">
      <div className="fhmold-drawing-toolbar">
        <label className="fhmold-field">
          <span className="fhmold-field-label">图纸</span>
          <select
            className="fhmold-select"
            value={active ? active.id : ''}
            onChange={(event) => setActiveId(event.target.value)}
            aria-label="选择图纸"
          >
            {sheets.map((sheet, index) => (
              <option value={sheet.id} key={sheet.id}>{index + 1}. {sheet.title}</option>
            ))}
          </select>
        </label>
        {active ? (
          <span className="fhmold-drawing-meta">
            {active.sheetSize ? <span className="fhmold-tag">{active.sheetSize}</span> : null}
            {active.widthMm > 0 && active.heightMm > 0 ? (
              <span className="fhmold-mono">{formatMm(active.widthMm, 0)} × {formatMm(active.heightMm, 0)}</span>
            ) : null}
          </span>
        ) : null}
        <span className="fhmold-toolbar-spacer" />
        <span className="fhmold-zoom">
          <button type="button" className="fhmold-icon-btn" onClick={() => setZoomClamped(zoom - ZOOM_STEP)} disabled={zoom <= MIN_ZOOM} aria-label="缩小图纸">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14" /></svg>
          </button>
          <span className="fhmold-zoom-value" aria-live="polite">{zoom}%</span>
          <button type="button" className="fhmold-icon-btn" onClick={() => setZoomClamped(zoom + ZOOM_STEP)} disabled={zoom >= MAX_ZOOM} aria-label="放大图纸">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </button>
          <button type="button" className="fhmold-icon-btn" onClick={() => setZoom(100)} disabled={zoom === 100} aria-label="恢复 100% 缩放">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" /></svg>
          </button>
        </span>
      </div>
      {safeSvg ? (
        <div className="fhmold-drawing-stage">
          <div className="fhmold-drawing-sheet" style={{ width: zoom + '%' }}>
            <div dangerouslySetInnerHTML={{ __html: safeSvg }} />
            <div className="fhmold-drawing-note">
              {active.title}
              {active.sheetSize ? ' · ' + active.sheetSize + ' 图幅' : ''}
              {' · 已过滤脚本与事件属性'}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          title="该图纸无法显示"
          desc="图纸 SVG 为空，或包含 script / 事件属性等不安全内容，已被清理。可切到其他图纸，或重新生成方案。"
        />
      )}
    </div>
  )
}

export default Drawing2D
