/**
 * AI MOM 管理系统插件（planb-erp）· 宿主入口。
 *
 * 打开本地 SQLite 数据库（默认 <PLANB_HOME>/erp），注册 /erp/api 回环接口，
 * 并向渲染层注入一段启动脚本，让页面里的 fetch('/erp/api/*') 被宿主重写到回环端口。
 * 数据位置、备份与恢复都由存储模块统一处理，接口只做参数校验与响应。
 */
import { ErpStore } from './db/store.js'
import { createApi } from './api/router.js'
import { registerErpTools } from './tools.js'

function loggerOf(ctx) {
  const source = ctx && ctx.logger
  if (source && typeof source.info === 'function') return source
  return { info: () => undefined, warn: () => undefined, error: () => undefined }
}

export function apply(ctx, config) {
  const logger = loggerOf(ctx)
  const disposers = []
  let store = null
  try {
    store = new ErpStore({
      pluginDir: ctx && ctx.dir,
      config: config && typeof config === 'object' ? config : {},
      logger,
    })
    store.open()
  } catch (error) {
    logger.error('ERP 数据库打开失败：' + String(error && error.message ? error.message : error))
    return () => undefined
  }

  void store.autoBackupIfNeeded()

  if (ctx && ctx.webServer && typeof ctx.webServer.register === 'function') {
    const api = createApi({ store, ctx })
    try {
      disposers.push(ctx.webServer.register({ kind: 'prefix', path: '/erp/api', handler: api }))
    } catch (error) {
      logger.warn('ERP 接口注册失败：' + String(error))
    }
    if (typeof ctx.webServer.tapIndex === 'function') {
      try {
        disposers.push(ctx.webServer.tapIndex((html) => {
          const source = String(html)
          if (source.includes('/erp/api/ping.js')) return source
          const tag = '<script src="/erp/api/ping.js"></script>'
          return source.includes('</body>') ? source.replace('</body>', tag + '</body>') : source + tag
        }))
      } catch (error) {
        logger.warn('ERP 回环前缀注入失败：' + String(error))
      }
    }
  } else {
    logger.warn('宿主未提供 webServer，ERP 页面接口不可用。')
  }

  if (ctx && ctx.tools && typeof ctx.tools.register === 'function') {
    try {
      const toolDisposers = registerErpTools({ store, ctx, logger })
      if (Array.isArray(toolDisposers)) disposers.push(...toolDisposers)
      else if (typeof toolDisposers === 'function') disposers.push(toolDisposers)
    } catch (error) {
      logger.warn('ERP AI 工具注册失败：' + String(error && error.message ? error.message : error))
    }
  }

  logger.info('AI MOM 已就绪：' + store.info().dbPath)

  return () => {
    for (const dispose of disposers) {
      try { if (typeof dispose === 'function') dispose() } catch (error) { logger.warn('ERP 清理失败：' + String(error)) }
    }
    try { if (store) store.close() } catch (error) { logger.warn('ERP 数据库关闭失败：' + String(error)) }
  }
}

export default { apply }
