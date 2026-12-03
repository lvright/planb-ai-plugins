/**
 * 五金模具工程客户端半部：只注册右侧预览 provider（id hardware-mold-preview），
 * 不注册左侧菜单或整页入口；样式通过唯一 style id 注入并在卸载时移除。
 *
 * .hmold 是方案 JSON，由宿主预览识别为 hmold kind；预览只读 document.content，
 * 不请求宿主服务，也不执行方案里的任何代码。
 */
import React from 'react'
import { HardwareMoldPreview } from './preview.jsx'
import { STYLE } from './styles.js'

const PLUGIN_ID = 'fabbox-hardware-mold'
const STYLE_ID = 'fabbox-hardware-mold-style'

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
      id: 'hardware-mold-preview',
      title: '五金模具方案',
      kinds: ['hmold'],
      order: 10,
      render: (document, context) => <HardwareMoldPreview document={document} context={context} />,
    }))
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    ctx.logger.info('五金模具方案预览已注册')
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

export { apply, HardwareMoldPreview }
export default { apply }
