/**
 * PLM 路由：/erp/api/plm。
 *
 * 处理器只整理查询参数、取当前操作员并写审计；编号生成、版本校验、附件校验、文件版本快照与
 * 发布/作废状态机都在 services/plm.js，产品维度的 BOM / 图文档 / 工程变更聚合在
 * services/plm-products.js。写方法已由路由器按 business.write 拦截；产品接口是纯只读 GET，
 * 登录后即可查看。附件本体只走 /:id/file 与 /:id/versions/:versionId/file，不进入列表与详情。
 */
import { queryText } from './helpers.js'
import {
  clearPlmDocumentFile, createPlmDocument, deletePlmDocument, getDocumentVersionFile, getPlmDocument,
  getPlmDocumentFile, listDocumentVersions, listPlmDocuments, obsoletePlmDocument, PLM_DOC_META,
  releasePlmDocument, restoreDocumentVersion, savePlmDocument,
} from '../services/plm.js'
import { getPlmProduct, listPlmProducts } from '../services/plm-products.js'

function listQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    docType: queryText(api.query, 'docType'),
    materialId: queryText(api.query, 'materialId'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function actorOf(api) {
  return api.store.currentUser()
}

export const routes = [
  ['GET', '/plm/meta', () => PLM_DOC_META],
  // 产品工作台：以物料为中心聚合 BOM 版本/结构、图文档与工程变更，纯只读，登录即可访问
  ['GET', '/plm/products', (api) => listPlmProducts(api.db, {
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
    asOf: queryText(api.query, 'asOf'),
  })],
  // asOf 为结构树生效基准日，depth 为展开深度（默认 10、上限 20）
  ['GET', '/plm/products/:materialId', (api) => getPlmProduct(api.db, api.params.materialId, {
    asOf: queryText(api.query, 'asOf'),
    depth: queryText(api.query, 'depth', '10'),
  })],
  ['GET', '/plm/documents', (api) => listPlmDocuments(api.db, listQuery(api))],
  ['GET', '/plm/documents/:id', (api) => getPlmDocument(api.db, api.params.id)],
  ['GET', '/plm/documents/:id/file', (api) => getPlmDocumentFile(api.db, api.params.id)],
  // 文件版本历史：列表只回快照元数据；历史文件下载与恢复必须落在当前图文档下
  ['GET', '/plm/documents/:id/versions', (api) => listDocumentVersions(api.db, api.params.id)],
  ['GET', '/plm/documents/:id/versions/:versionId/file', (api) =>
    getDocumentVersionFile(api.db, api.params.id, api.params.versionId)],
  ['POST', '/plm/documents/:id/versions/:versionId/restore', (api) => {
    const result = restoreDocumentVersion(api.db, api.params.id, api.params.versionId, actorOf(api))
    api.audit('plm.document.version.restore', 'plm_document', result.row.id,
      result.row.code + ' 恢复文件版本 v' + result.source.file_version + '（文档版本 ' + result.source.version + '）')
    return result
  }],
  ['DELETE', '/plm/documents/:id/file', (api) => {
    const result = clearPlmDocumentFile(api.db, api.params.id)
    api.audit('plm.document.file.clear', 'plm_document', result.row.id, result.row.code)
    return result
  }],
  ['POST', '/plm/documents', (api) => {
    const result = createPlmDocument(api.db, api.body, actorOf(api))
    api.audit('plm.document.create', 'plm_document', result.row.id, result.row.code + ' ' + result.row.name)
    return result
  }],
  ['PUT', '/plm/documents/:id', (api) => {
    const result = savePlmDocument(api.db, api.params.id, api.body, actorOf(api))
    api.audit('plm.document.update', 'plm_document', result.row.id, result.row.code + ' ' + result.row.name + ' 版本 ' + result.row.version)
    return result
  }],
  ['DELETE', '/plm/documents/:id', (api) => {
    const result = deletePlmDocument(api.db, api.params.id)
    api.audit('plm.document.delete', 'plm_document', result.id, result.code)
    return result
  }],
  ['POST', '/plm/documents/:id/release', (api) => {
    const result = releasePlmDocument(api.db, api.params.id, api.body)
    api.audit('plm.document.release', 'plm_document', result.row.id, result.row.code + ' 生效 ' + result.row.effective_date)
    return result
  }],
  ['POST', '/plm/documents/:id/obsolete', (api) => {
    const result = obsoletePlmDocument(api.db, api.params.id)
    api.audit('plm.document.obsolete', 'plm_document', result.row.id, result.row.code)
    return result
  }],
]
