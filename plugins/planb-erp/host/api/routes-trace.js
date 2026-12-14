/**
 * 条码与全链路追溯路由。
 *
 * 只读接口：搜索、实体链路、条码数据与精确查找。参数整理在这里完成，
 * SQL 参数绑定与业务组装都在 ../services/trace.js，便于脚本与 AI 工具复用。
 */
import { queryText } from './helpers.js'
import { traceBarcode, traceEntity, traceGraph, traceLookup, traceSearch } from '../services/trace.js'

export const routes = [
  ['GET', '/trace/search', (api) => traceSearch(api.db, queryText(api.query, 'q') || queryText(api.query, 'keyword'))],
  ['GET', '/trace/entity', (api) => traceEntity(api.db,
    queryText(api.query, 'type') || queryText(api.query, 'entityType'), queryText(api.query, 'id'))],
  ['GET', '/trace/graph', (api) => traceGraph(api.db, queryText(api.query, 'type'), queryText(api.query, 'id'))],
  ['GET', '/trace/barcode', (api) => traceBarcode(api.db,
    queryText(api.query, 'type'), queryText(api.query, 'id'))],
  ['GET', '/trace/lookup', (api) => traceLookup(api.db, queryText(api.query, 'code') || queryText(api.query, 'q'))],
]
