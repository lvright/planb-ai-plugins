/**
 * 编码规则路由：规则列表、保存与预览。
 *
 * 编码规则只作用于基础资料；科目与币别保持手工编码，不在此接口维护。
 */
import { listRules, previewRule, updateRule } from '../services/code-rules.js'

export const routes = [
  ['GET', '/code-rules', (api) => ({ rules: listRules(api.store.requireDb()) })],
  ['PUT', '/code-rules/:entity', (api) => ({ rule: updateRule(api.store, api.params.entity, api.body || {}) })],
  ['POST', '/code-rules/preview', (api) => previewRule(api.store, api.body || {})],
]
