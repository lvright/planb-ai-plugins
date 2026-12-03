/**
 * fabbox-pcb 客户端半部：只注册右侧预览 provider（kinds: pcb），不注册左侧菜单或整页入口。
 *
 * 工作区里的 .kicad_pro / .kicad_pcb / .kicad_sch 由宿主识别为 pcb kind 后点开，
 * provider 拿到文件路径，向宿主 /pcb/api 取解析结果并渲染 PCB / 原理图 / 层叠 / BOM / 网络 / 检查 / 报价。
 */
import React from 'react'
import { PcbPreview } from './page.jsx'
import { STYLE } from './styles.js'

const PLUGIN_ID = 'fabbox-pcb'
const STYLE_ID = 'fabbox-pcb-style'

function injectStyle(ctx) {
  const run = () => {
    if (typeof document === 'undefined' || !document.head) return () => {}
    let element = document.getElementById(STYLE_ID)
    if (!element) {
      element = document.createElement('style')
      element.id = STYLE_ID
      element.setAttribute('data-plugin', PLUGIN_ID)
      element.textContent = STYLE
      document.head.appendChild(element)
    }
    return () => {
      try {
        if (element && element.parentNode) element.parentNode.removeChild(element)
      } catch (error) {
        // 节点可能已被宿主清理。
      }
    }
  }
  if (ctx && typeof ctx.effect === 'function') {
    try {
      ctx.effect(run, 'pcb-style')
      return null
    } catch (error) {
      return run()
    }
  }
  return run()
}

function apply(ctx) {
  const disposers = []
  const removeStyle = injectStyle(ctx)
  if (typeof removeStyle === 'function') disposers.push(removeStyle)

  const preview = ctx && ctx.preview
  if (preview && typeof preview.register === 'function') {
    disposers.push(preview.register({
      id: 'pcb-workbench',
      title: 'PCB 工程',
      kinds: ['pcb'],
      order: 10,
      render: (document, context) => <PcbPreview document={document} context={context} />
    }))
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    try {
      ctx.logger.info('PCB 工程预览已注册：点击 .kicad_pro / .kicad_pcb / .kicad_sch 打开工作台')
    } catch (error) {
      // 日志不可用不影响功能。
    }
  }

  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        // 单个资源清理失败不阻塞其它清理。
      }
    }
  }
}

export { apply, PcbPreview }
export default { apply }
