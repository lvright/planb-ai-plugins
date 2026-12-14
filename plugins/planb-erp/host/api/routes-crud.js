/**
 * 基础资料 CRUD 路由：/erp/api/basedata/:entity。
 */
import { accountTree, deleteEntity, entityNames, getEntity, listEntity, saveEntity } from '../services/basedata.js'
import { queryText } from './helpers.js'

function queryOf(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    category: queryText(api.query, 'category'),
    type: queryText(api.query, 'type'),
    pageSize: queryText(api.query, 'pageSize', '1000'),
    offset: queryText(api.query, 'offset', '0'),
  }
}

export const routes = [
  ['GET', '/ping.js', (api) => {
    api.res.statusCode = 200
    api.res.setHeader('content-type', 'application/javascript; charset=utf-8')
    api.res.setHeader('cache-control', 'no-store')
    api.res.end('window.__PLANB_ERP_BOOT__=Date.now();')
  }],
  ['GET', '/ping', () => ({ plugin: 'planb-erp', version: '1.0.0', time: Date.now() })],
  ['GET', '/basedata/meta/entities', () => ({ entities: entityNames() })],
  ['GET', '/basedata/accounts/tree', (api) => ({
    rows: accountTree(api.store, {
      withBalance: queryText(api.query, 'withBalance') === '1',
      period: queryText(api.query, 'period'),
    }),
  })],
  ['GET', '/basedata/:entity', (api) => {
    if (api.params.entity === 'accounts') {
      const data = listEntity(api.store, 'accounts', queryOf(api))
      return data
    }
    return listEntity(api.store, api.params.entity, queryOf(api))
  }],
  ['GET', '/basedata/:entity/:key', (api) => ({ row: getEntity(api.store, api.params.entity, api.params.key) })],
  ['POST', '/basedata/:entity', (api) => ({ row: saveEntity(api.store, api.params.entity, api.body) })],
  ['PUT', '/basedata/:entity/:key', (api) => {
    const payload = { ...api.body }
    payload[api.params.entity === 'accounts' || api.params.entity === 'currencies' ? 'code' : 'id'] = api.params.key
    return { row: saveEntity(api.store, api.params.entity, payload) }
  }],
  ['DELETE', '/basedata/:entity/:key', (api) => deleteEntity(api.store, api.params.entity, api.params.key)],
]
