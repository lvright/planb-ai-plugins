/**
 * 质量不良项模板路由：/erp/api/quality/defect-templates。
 *
 * 字典、列表与详情只读；写方法由路由器按 business.write 权限统一拦截，
 * 出纳与查看者只能查询模板。模板不属于期间凭证，已结账期间仍可维护。
 * 首次读取列表 / 字典时顺带幂等补齐内置来料、过程、成品、出货模板，
 * 补写失败只记日志，不能阻塞只读查询；补写成功写一条审计。
 */
import { queryText } from './helpers.js'
import {
  deleteQualityDefectTemplate,
  ensureBuiltinDefectTemplates,
  getQualityDefectTemplate,
  listQualityDefectTemplates,
  qualityDefectTemplateMeta,
  saveQualityDefectTemplate,
} from '../services/quality-defect-templates.js'

function listQueryOf(api) {
  return {
    type: queryText(api.query, 'type'),
    status: queryText(api.query, 'status'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function displayOf(row) {
  return row.code + ' ' + row.name + '（' + row.type_label + '，' + row.item_count + ' 项）'
}

/** 内置模板补齐：只在首次读取时真正写入，之后靠 app_meta 标记直接返回。 */
function seedBuiltinTemplates(api) {
  try {
    const seeded = ensureBuiltinDefectTemplates(api.store)
    if (seeded && seeded.created > 0) {
      api.audit('quality.defect_template.seed', 'quality_defect_template', 'builtin',
        '内置不良项模板 ' + seeded.created + ' 套：' + seeded.templates.map((row) => row.code + ' ' + row.name).join('、'))
    }
    return seeded
  } catch (error) {
    const logger = api.ctx && api.ctx.logger
    if (logger && typeof logger.warn === 'function') {
      logger.warn('ERP 内置不良项模板初始化失败：' + String(error && error.message ? error.message : error))
    }
    return { seeded: false, created: 0, templates: [], reason: '初始化失败' }
  }
}

export const routes = [
  // 字典接口必须排在 /quality/defect-templates/:id 之前，否则 meta 会被当成模板 ID 查询
  ['GET', '/quality/defect-templates/meta', (api) => {
    seedBuiltinTemplates(api)
    return qualityDefectTemplateMeta(api.store)
  }],
  ['GET', '/quality/defect-templates', (api) => {
    seedBuiltinTemplates(api)
    return listQualityDefectTemplates(api.store, listQueryOf(api))
  }],
  // 详情同时接受数值 ID 与 BT 模板编码，检验标准导入时按 ID 取整份不良项清单
  ['GET', '/quality/defect-templates/:id', (api) => getQualityDefectTemplate(api.store, api.params.id)],
  ['POST', '/quality/defect-templates', (api) => {
    const result = saveQualityDefectTemplate(api.store, api.body)
    api.audit('quality.defect_template.create', 'quality_defect_template', String(result.row.id), displayOf(result.row))
    return result
  }],
  ['PUT', '/quality/defect-templates/:id', (api) => {
    const result = saveQualityDefectTemplate(api.store, { ...api.body, id: api.params.id })
    api.audit('quality.defect_template.update', 'quality_defect_template', String(result.row.id), displayOf(result.row))
    return result
  }],
  ['DELETE', '/quality/defect-templates/:id', (api) => {
    const result = deleteQualityDefectTemplate(api.store, api.params.id)
    api.audit('quality.defect_template.delete', 'quality_defect_template', String(result.id), result.code + ' ' + result.name)
    return result
  }],
]
