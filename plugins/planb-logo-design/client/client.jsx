/**
 * planb-logo-design 客户端入口：注册左侧菜单整页、.logo 预览 provider 与 /logo 斜杠命令。
 *
 * 由 scripts/build-client.mjs 打包为 classic script；宿主通过 factory(require) 注入 react。
 */
import React from 'react'
import { Icon } from './icons.jsx'
import { LogoPage } from './page.jsx'
import { LogoPreview } from './preview.jsx'
import { buildSlashPrompt } from './prompt.js'
import { STYLE } from './styles.js'

const PLUGIN_ID = 'planb-logo-design'
const STYLE_ID = 'planb-logo-design-style'

function SidebarEntry({ size = 16 }) {
  return <Icon name="mark" size={size} strokeWidth={1.8} />
}

function apply(ctx) {
  const disposers = []
  const push = (dispose) => {
    if (typeof dispose === 'function') disposers.push(dispose)
  }

  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    style.setAttribute('data-plugin', PLUGIN_ID)
    style.textContent = STYLE
    document.head.appendChild(style)
    push(() => {
      try {
        if (style && style.parentNode) style.parentNode.removeChild(style)
      } catch {
        // 宿主卸载时可能已清理样式节点。
      }
    })
  }

  const slots = ctx && ctx.slots
  if (slots && typeof slots.register === 'function') {
    try {
      push(slots.register(
        { name: 'sidebar.panellist', id: PLUGIN_ID, order: 30, label: 'Logo 设计', icon: 'pen-tool' },
        SidebarEntry,
      ))
    } catch (error) {
      // 侧栏入口失败时仍保留预览与斜杠命令。
    }
    try {
      push(slots.register(
        { name: 'main', id: 'planb-logo-design-page', key: PLUGIN_ID, order: 30, label: 'Logo 设计' },
        LogoPage,
      ))
    } catch (error) {
      // 整页注册失败时宿主会展示插件错误卡片。
    }
  }

  const preview = ctx && ctx.preview
  if (preview && typeof preview.register === 'function') {
    try {
      push(preview.register({
        id: 'logo-preview',
        title: 'Logo 品牌方案',
        kinds: ['logo'],
        order: 20,
        render: (document, context) => <LogoPreview document={document} context={context} />,
      }))
    } catch (error) {
      // 预览注册失败不影响工作台与工具。
    }
  }

  if (ctx && ctx.locale && typeof ctx.locale.register === 'function') {
    try {
      ctx.locale.register(PLUGIN_ID, {
        zh: { label: 'Logo 设计', workbench: 'Logo 设计工作台', preview: 'Logo 品牌方案' },
        en: { label: 'Logo Design', workbench: 'Logo design workbench', preview: 'Logo brand scheme' },
      })
    } catch {
      // 语言包不是关键路径。
    }
  }

  if (ctx && ctx.commands && typeof ctx.commands.register === 'function') {
    try {
      push(ctx.commands.register({
        id: 'logo',
        label: 'Logo 设计',
        description: '用内置 Logo 设计技能开启一次标识设计、评审、改版、品牌系统或资产导出',
        keywords: ['logo', '标识', '标志', '品牌', 'vi', 'svg', '设计'],
        icon: 'pen-tool',
        run: ({ insertText, toast }) => {
          insertText(buildSlashPrompt())
          toast('已插入 Logo 设计任务模板，补充品牌信息后发送', 'info')
        },
      }))
    } catch (error) {
      // 斜杠命令失败不影响工作台。
    }
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    try {
      ctx.logger.info('Logo 设计已就绪：左侧工作台、.logo 预览与 /logo 指令')
    } catch {
      // 忽略日志通道失败。
    }
  }

  return () => {
    for (const dispose of disposers.splice(0).reverse()) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {
        // 单个资源清理失败不阻塞其他卸载。
      }
    }
  }
}

export { apply, LogoPage, LogoPreview, SidebarEntry }
export default { apply }
