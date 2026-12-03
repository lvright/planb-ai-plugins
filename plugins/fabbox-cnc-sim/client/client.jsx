/**
 * CNC 报告客户端半部：只注册右侧预览 provider（id cnc-simulation），
 * 不注册左侧菜单或整页入口。.cnc 交付物由宿主预览识别为 cnc kind。
 *
 * 预览只读作业 JSON（schema cnc-report/2），不解析 G 代码，也不加载机床模型。
 */
import React from 'react'
import { CncPreview } from './preview.jsx'
import { STYLE } from './styles.js'

const STYLE_ID = 'fabbox-cnc-sim-style'

function apply(ctx) {
  const disposers = []
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    style.setAttribute('data-plugin', 'fabbox-cnc-sim')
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
      id: 'cnc-simulation',
      title: 'CNC 加工报告',
      kinds: ['cnc'],
      order: 10,
      render: (document, context) => <CncPreview document={document} context={context} />,
    }))
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    ctx.logger.info('CNC 加工报告预览已注册')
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

export { apply, CncPreview }
export default { apply }
