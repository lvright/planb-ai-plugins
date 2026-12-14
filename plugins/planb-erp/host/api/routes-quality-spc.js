/**
 * 质量 SPC 过程能力分析路由：只读的 /quality/spc 汇总接口。
 *
 * 参数校验、日期 / 期间换算与统计口径都在 services/quality-spc.js，
 * 路由只收集查询参数并把中文错误交给路由器统一转 400。
 */
import { buildSpcAnalysis } from '../services/quality-spc.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  ['GET', '/quality/spc', (api) => buildSpcAnalysis(api.store, queryOf(api,
    ['period', 'standardId', 'materialId', 'itemIndex', 'from', 'to']))],
]
