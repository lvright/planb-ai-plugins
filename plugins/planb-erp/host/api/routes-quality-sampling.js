/**
 * AQL 抽样方案与抽检记录路由：只读的方案接口 /quality/sampling-plan(s)，
 * 以及归档抽检记录的 POST /quality/sampling-records 与分页查询 GET /quality/sampling-records。
 *
 * 参数校验、二项接收数 Ac / 拒收数 Re、生产方风险与判定口径都在
 * services/quality-sampling.js，路由只收集参数并把中文错误交给路由器统一转 400；
 * 写接口权限由路由器的路径规则（/quality/* → 业务单据）统一校验。
 */
import {
  buildSamplingPlan, createSamplingRecord, listSamplingPlans, listSamplingRecords,
} from '../services/quality-sampling.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  ['GET', '/quality/sampling-plan', (api) => buildSamplingPlan(api.store, queryOf(api,
    ['standardId', 'lotSize', 'defectives', 'sampleSize']))],
  ['GET', '/quality/sampling-plans', (api) => listSamplingPlans(api.store, queryOf(api,
    ['lotSize', 'defectives']))],
  ['GET', '/quality/sampling-records', (api) => listSamplingRecords(api.store, queryOf(api,
    ['inspectionId', 'standardId', 'from', 'to', 'verdict', 'page', 'pageSize']))],
  ['POST', '/quality/sampling-records', (api) => createSamplingRecord(api.store, api.body)],
]
