/**
 * 注塑模具工程客户端半部：只注册右侧预览 provider（id mold-preview），
 * 不注册左侧菜单或整页入口；样式通过唯一 style id 注入并在卸载时移除。
 *
 * .mold 是方案 JSON，由宿主预览识别为 mold kind；预览只读 document.content，
 * 不请求宿主 HTTP，也不执行方案中的任何代码。
 */
import React from 'react'
import { MoldPreview } from './preview.jsx'
import { STYLE } from './styles.js'

const PLUGIN_ID = 'fabbox-injection-mold'
const STYLE_ID = 'fabbox-injection-mold-style'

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
      // 样式节点可能已被宿主清理。
    }
  })

  const preview = ctx && ctx.preview
  if (preview && typeof preview.register === 'function') {
    disposers.push(preview.register({
      id: 'mold-preview',
      title: '注塑模具方案',
      kinds: ['mold'],
      order: 10,
      render: (document, context) => <MoldPreview document={document} context={context} />,
    }))
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    ctx.logger.info('注塑模具方案预览已注册')
  }

  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {
        // 单个资源清理失败不应阻塞其他清理。
      }
    }
  }
}

export { apply, MoldPreview }
export default { apply }
