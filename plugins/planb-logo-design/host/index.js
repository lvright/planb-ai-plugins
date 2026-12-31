/**
 * planb-logo-design 宿主入口：注册 Logo 设计工具与插件页回环接口。
 *
 * 工具与脚本产物写入当前会话工作区；插件安装目录只读。宿主没有 webServer 或 tools 服务时
 * 仅跳过对应能力，避免影响其他插件。
 */
import { createApi, API_ROUTES } from './api.js'
import { createTools, PLUGIN_ID, PLUGIN_VERSION } from './tools.js'

function loggerOf(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

export function apply(ctx, rawConfig) {
  const logger = loggerOf(ctx)
  const config = {
    pythonPath: rawConfig && typeof rawConfig.pythonPath === 'string' ? rawConfig.pythonPath.trim() : '',
    outputSubdir: rawConfig && typeof rawConfig.outputSubdir === 'string' && rawConfig.outputSubdir.trim() ? rawConfig.outputSubdir.trim() : 'logo-design',
  }
  const disposers = []
  const add = (dispose) => {
    if (typeof dispose === 'function') disposers.push(dispose)
  }

  if (ctx && ctx.tools && typeof ctx.tools.register === 'function') {
    let registered = 0
    for (const tool of createTools({ ctx, config, logger })) {
      try {
        add(ctx.tools.register(tool))
        registered += 1
      } catch (error) {
        logger.warn('Logo 设计工具注册失败：' + tool.definition.name, { error: error && error.message ? error.message : String(error) })
      }
    }
    logger.info('Logo 设计工具已注册', { count: registered, version: PLUGIN_VERSION })
  } else {
    logger.warn('planb-logo-design 已激活，但宿主没有提供 tools 服务')
  }

  if (ctx && ctx.webServer && typeof ctx.webServer.register === 'function') {
    const api = createApi({ ctx, config, logger })
    for (const [routePath, kind] of Object.entries(API_ROUTES)) {
      try {
        add(ctx.webServer.register({ kind: 'exact', path: routePath, handler: api[kind] }))
      } catch (error) {
        logger.warn('Logo 设计回环路由注册失败：' + routePath, { error: error && error.message ? error.message : String(error) })
      }
    }
    if (typeof ctx.webServer.tapIndex === 'function') {
      try {
        add(ctx.webServer.tapIndex((html) => {
          const source = String(html)
          if (source.includes('/logo/api/ping.js')) return source
          const tag = '<script src="/logo/api/ping.js"></script>'
          return source.includes('</body>') ? source.replace('</body>', tag + '</body>') : source + tag
        }))
      } catch (error) {
        logger.warn('Logo 设计 ping 脚本注入失败', { error: error && error.message ? error.message : String(error) })
      }
    }
  } else {
    logger.warn('planb-logo-design 已激活，但宿主没有提供 webServer 服务，插件页数据不可用')
  }

  return () => {
    for (const dispose of disposers.splice(0).reverse()) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        logger.warn('Logo 设计资源释放失败', { error: error && error.message ? error.message : String(error) })
      }
    }
  }
}

export { PLUGIN_ID, PLUGIN_VERSION, createTools, createApi }
export default { apply }
