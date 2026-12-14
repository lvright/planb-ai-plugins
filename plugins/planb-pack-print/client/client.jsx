/**
 * planb-pack-print 客户端半部：只注册右侧 .pack 预览 provider（pack-preview），
 * 不注册左侧菜单。样式通过唯一 style id 注入并在卸载时清理。
 *
 * .pack 是只读方案 JSON；预览只读 document.content，不请求宿主 HTTP，也不执行方案代码。
 */
import React from 'react'
import { PackPreview } from './preview.jsx'
import { STYLE } from './styles.js'

const PLUGIN_ID = 'planb-pack-print'
const STYLE_ID = 'planb-pack-print-style'

function apply(ctx) {
  const disposers = []
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    style.setAttribute('data-plugin', PLUGIN_ID)
    style.textContent = STYLE
    document.head.appendChild(style)
  }
  disposers.push(() => {
    try {
      if (style && style.parentNode) style.parentNode.removeChild(style)
    } catch {
      // 宿主可能已清理样式节点。
    }
  })
  const preview = ctx && ctx.preview
  if (preview && typeof preview.register === 'function') {
    disposers.push(preview.register({
      id: 'pack-preview',
      title: '包装印刷方案',
      kinds: ['pack'],
      order: 10,
      render: (document, context) => <PackPreview document={document} context={context} />,
    }))
  }
  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') ctx.logger.info('包装印刷方案预览已注册')
  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {
        // 单个清理失败不阻塞其他资源。
      }
    }
  }
}

export { apply, PackPreview }
export default { apply }
