/**
 * planb-erp 客户端入口：注册左侧菜单入口与整页工作台，并注入工作台样式。
 *
 * 由 scripts/build-client.mjs 打包为 classic script，宿主加载器注入 react 与 jsx runtime。
 */
import { ErpShell, ErpSidebarEntry } from './erp/shell.jsx'

const PLUGIN_ID = 'planb-erp'
export function apply(ctx) {
  const disposers = []

  const slots = ctx && ctx.slots
  if (slots && typeof slots.register === 'function') {
    const meta = { order: 20, label: 'AI MOM 管理系统' }
    try {
      disposers.push(slots.register(
        Object.assign({}, meta, { name: 'sidebar.panellist', id: PLUGIN_ID, icon: 'wallet' }),
        ErpSidebarEntry,
      ))
    } catch (error) {
      // 侧栏入口不可用时仍保留整页
    }
    try {
      disposers.push(slots.register(
        Object.assign({}, meta, { name: 'main', id: PLUGIN_ID + '-page', key: PLUGIN_ID }),
        ErpShell,
      ))
    } catch (error) {
      // 主页面注册失败时宿主会展示插件错误卡片
    }
  }

  if (ctx && ctx.locale && typeof ctx.locale.register === 'function') {
    try {
      ctx.locale.register(PLUGIN_ID, { zh: { label: 'AI MOM 管理系统' }, en: { label: 'AI MOM' } })
    } catch (error) { /* 语言包失败不影响页面 */ }
  }

  if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
    try { ctx.logger.info('AI MOM 已就绪：左侧菜单入口 + 整页制造运营管理') } catch (error) { /* 忽略日志失败 */ }
  }

  return () => {
    for (const dispose of disposers) {
      try { if (typeof dispose === 'function') dispose() } catch (error) { /* 清理失败不阻塞卸载 */ }
    }
  }
}

export default { apply }
