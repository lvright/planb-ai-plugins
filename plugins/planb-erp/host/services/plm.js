/**
 * PLM 服务：图文档、BOM 多级结构与反查。
 *
 * 图文档按物料挂接并可选关联 BOM，版本与发布状态控制生效：草稿可改可删，发布写入生效日期，
 * 作废保留历史。图文档附件可选，只允许 PNG / JPEG / WEBP / GIF / PDF 且解码后不超过
 * 2 MB，入库前按 MIME、扩展名与文件头三方核对；附件本体只由文件接口读取。
 * 附件每次新建 / 替换 / 版本变化都在 plm_document_versions 追加一条写时快照，版本历史只追加，
 * 草稿可把任意历史快照恢复为当前附件；同一文件与文档版本重复保存按内容去重，旧账套第一次
 * 读取版本列表时把当前附件回填成第一条快照。
 * BOM 结构从 boms / bom_lines 实时展开，按基准日（asOf，默认今天）
 * 在同成品的启用 BOM 中只认生效且生效日期最新的一版，未生效 / 已失效版本不参与；
 * 子件继续递归，用祖先链检测循环并以深度上限兜底；反查默认只查直接使用该物料的
 * 生效 BOM，传 multi 时沿成品物料向上追溯多级父 BOM。同成品全部版本都不生效时
 * 返回中文 warning，不静默换成其他版本。图文档编号按期间取流水，并与种子/历史编号对齐。
 */
import {
  all, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { bomEffectiveInfo, normalizeDate } from './production.js'

export const PLM_DOC_TYPES = ['drawing', 'specification', '3d', 'other']
export const PLM_DOC_STATUSES = ['draft', 'released', 'obsolete']

/** 附件类型白名单：MIME 与扩展名一一对应，上传时再按文件头二次确认。 */
export const PLM_ATTACHMENT_TYPES = [
  { mime: 'image/png', ext: 'png' },
  { mime: 'image/jpeg', ext: 'jpg' },
  { mime: 'image/webp', ext: 'webp' },
  { mime: 'image/gif', ext: 'gif' },
  { mime: 'application/pdf', ext: 'pdf' },
]

const ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024
const ATTACHMENT_EXTENSIONS = {
  'image/png': ['png'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/webp': ['webp'],
  'image/gif': ['gif'],
  'application/pdf': ['pdf'],
}
const ATTACHMENT_MIME_BY_EXTENSION = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
}

const DOC_TYPE_LABELS = {
  drawing: '图纸',
  specification: '规范',
  '3d': '3D 模型',
  other: '其他',
}

const DOC_STATUS_LABELS = {
  draft: '草稿',
  released: '已发布',
  obsolete: '已作废',
}

/** 图文档类型、状态与附件约束字典：客户端抽屉、过滤器、标签与本地校验共用一份来源。 */
export const PLM_DOC_META = {
  docTypes: PLM_DOC_TYPES.map((id) => ({ id, label: DOC_TYPE_LABELS[id] })),
  statuses: PLM_DOC_STATUSES.map((id) => ({ id, label: DOC_STATUS_LABELS[id] })),
  attachment: {
    max_bytes: ATTACHMENT_MAX_BYTES,
    types: PLM_ATTACHMENT_TYPES.map((item) => ({ mime: item.mime, ext: item.ext })),
  },
}

const VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const CODE_PATTERN = /^[A-Za-z0-9._-]{1,32}$/
const TREE_DEPTH_LIMIT = 20
const WHERE_USED_DEPTH_LIMIT = 10

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

/** 操作员姓名按显示名优先；没有用户身份时退回系统。 */
export function actorNameOf(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.display_name, text(source.username, '系统'))
}

/** 版本号必须非空且只含字母、数字、点、下划线与短横线，避免把任意文本写进版本比较。 */
export function versionOf(input, label = '版本') {
  const value = text(input)
  if (!value) throw new Error(label + '不能为空。')
  if (!VERSION_PATTERN.test(value)) {
    throw new Error(label + '只能包含字母、数字、点、下划线与短横线，最多 16 位：' + value)
  }
  return value
}

function dateOf(input, label = '日期') {
  const value = text(input)
  if (!value) return ''
  if (!DATE_PATTERN.test(value)) throw new Error(label + '格式必须是 YYYY-MM-DD：' + value)
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  const probe = new Date(year, month - 1, day)
  if (probe.getFullYear() !== year || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw new Error(label + '不是有效日期：' + value)
  }
  return value
}

function docTypeOf(input) {
  const value = text(input, 'drawing')
  if (!PLM_DOC_TYPES.includes(value)) {
    throw new Error('图文档类型不合法：' + (value || '未填写') + '（可选 drawing / specification / 3d / other）')
  }
  return value
}

/** 物料可选：图文档可以只挂料号之外的总图，传了 ID 就必须存在。 */
function materialOf(db, input, label = '物料') {
  const raw = text(input)
  if (!raw) return null
  const id = int(raw)
  if (id < 1) throw new Error(label + ' ID 不合法：' + raw)
  const row = get(db, 'SELECT id, code, name, spec, unit FROM materials WHERE id = ?', [id])
  if (!row) throw new Error(label + '不存在：' + raw)
  return row
}

/** 关联 BOM 可选：传了 ID 就必须存在，空值表示解除关联；不限制 BOM 状态，停用版本同样可作为图文档依据。 */
function bomOf(db, input, label = 'BOM ') {
  const raw = text(input)
  if (!raw) return null
  const id = int(raw)
  if (id < 1) throw new Error(label + 'ID 不合法：' + raw)
  const row = get(db, 'SELECT id, code, name, version, status, material_id FROM boms WHERE id = ?', [id])
  if (!row) throw new Error(label + '不存在：' + raw)
  return row
}

function attachmentExtensionOf(fileName) {
  const name = text(fileName)
  const index = name.lastIndexOf('.')
  return index >= 0 ? name.slice(index + 1).toLowerCase() : ''
}

/** 文件头嗅探：只认白名单内的真实格式，避免改扩展名的伪附件入库。 */
function attachmentMagicTypeOf(buffer) {
  if (!buffer || !buffer.length) return ''
  const head = (start, end) => buffer.subarray(start, end).toString('latin1')
  if (buffer.length >= 8 && buffer[0] === 0x89 && head(1, 4) === 'PNG' &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a) return 'image/png'
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (buffer.length >= 6 && (head(0, 6) === 'GIF87a' || head(0, 6) === 'GIF89a')) return 'image/gif'
  if (buffer.length >= 12 && head(0, 4) === 'RIFF' && head(8, 12) === 'WEBP') return 'image/webp'
  if (buffer.length >= 5 && head(0, 5) === '%PDF-') return 'application/pdf'
  return ''
}

/** 解码 base64：允许传 data URL，但必须长度合法、字符集合法，避免 Buffer 静默截断脏数据。 */
function decodeAttachmentData(input) {
  let raw = text(input)
  let dataUrlMime = ''
  const dataUrl = /^data:([^;,]+);base64,([\s\S]+)$/i.exec(raw)
  if (dataUrl) {
    dataUrlMime = text(dataUrl[1]).toLowerCase()
    raw = dataUrl[2]
  }
  raw = raw.replace(/\s+/g, '')
  if (!raw) throw new Error('附件内容不能为空。')
  if (raw.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
    throw new Error('附件内容不是合法的 base64 编码。')
  }
  return { base64: raw, buffer: Buffer.from(raw, 'base64'), dataUrlMime }
}

/**
 * 附件字段：file_data 为空表示本次不更换附件（新建即无附件）。
 * 有内容时 MIME、扩展名、文件头三者必须一致，并按解码后的字节数校验 2 MB 上限；
 * file_size 由服务端按解码结果写入，客户端传值仅用于发现传输截断。
 */
function attachmentFieldsOf(body) {
  const input = body && typeof body === 'object' ? body : {}
  const rawData = text(input.file_data)
  if (!rawData) return null
  const decoded = decodeAttachmentData(rawData)
  const buffer = decoded.buffer
  if (!buffer.length) throw new Error('附件内容不能为空。')
  if (buffer.length > ATTACHMENT_MAX_BYTES) {
    throw new Error('附件不能超过 ' + (ATTACHMENT_MAX_BYTES / 1024 / 1024) + ' MB（当前 ' +
      (buffer.length / 1024 / 1024).toFixed(2) + ' MB）。')
  }
  const sniffed = attachmentMagicTypeOf(buffer)
  if (!sniffed) throw new Error('附件文件头无法识别，仅支持 PNG / JPEG / WEBP / GIF / PDF。')
  const fileName = text(input.file_name)
  const extension = attachmentExtensionOf(fileName)
  const extensionMime = extension ? ATTACHMENT_MIME_BY_EXTENSION[extension] : ''
  if (extension && !extensionMime) {
    throw new Error('附件扩展名不支持：.' + extension + '（仅允许 png / jpg / jpeg / webp / gif / pdf）。')
  }
  if (extensionMime && extensionMime !== sniffed) {
    throw new Error('附件扩展名与文件内容不一致：' + fileName + ' 实际文件头是 ' + sniffed + '。')
  }
  const declaredMimes = [text(input.file_type).toLowerCase(), decoded.dataUrlMime].filter(Boolean)
  for (const declared of declaredMimes) {
    if (!ATTACHMENT_EXTENSIONS[declared]) {
      throw new Error('附件类型不合法：' + declared + '（仅允许 PNG / JPEG / WEBP / GIF / PDF）。')
    }
    if (declared !== sniffed) {
      throw new Error('附件类型与文件内容不一致：声明 ' + declared + '，实际文件头是 ' + sniffed + '。')
    }
  }
  const declaredSize = int(text(input.file_size))
  if (declaredSize && declaredSize !== buffer.length) {
    throw new Error('附件大小与文件内容不一致：声明 ' + declaredSize + ' 字节，实际 ' + buffer.length + ' 字节。')
  }
  return {
    file_name: fileName || 'attachment.' + ATTACHMENT_EXTENSIONS[sniffed][0],
    file_data: decoded.base64,
    file_type: sniffed,
    file_size: buffer.length,
  }
}

/** 列表与详情统一列集合：不查 base64 本体，只回附件是否存在，避免列表响应被大字段撑爆。 */
const DOCUMENT_COLUMNS = `d.id, d.code, d.name, d.material_id, d.bom_id, d.doc_type, d.version, d.status,
  d.file_name, d.file_path, d.file_type, d.file_size, d.owner, d.effective_date, d.remark,
  d.created_at, d.updated_at,
  CASE WHEN d.file_data <> '' THEN 1 ELSE 0 END AS has_file,
  (SELECT COUNT(*) FROM engineering_change_items i
    JOIN engineering_changes c ON c.id = i.change_id
    WHERE i.item_type = 'document' AND i.item_id = d.id
      AND c.status NOT IN ('cancelled', 'rejected')) AS change_ref_count,
  (SELECT c.number FROM engineering_change_items i
    JOIN engineering_changes c ON c.id = i.change_id
    WHERE i.item_type = 'document' AND i.item_id = d.id
      AND c.status NOT IN ('cancelled', 'rejected')
    ORDER BY c.id LIMIT 1) AS change_ref_number`

/** 图文档编号 WB-YYYYMM-0001：按期间独立流水，并对齐种子与历史已写入的编号。 */
function nextPlmCode(db) {
  const period = periodOfDate(today())
  const key = 'WB:' + period
  const stem = 'WB-' + period.replace('-', '') + '-'
  const sequence = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  if (!sequence || sequence.period !== period) {
    let max = 0
    for (const row of all(db, 'SELECT code FROM plm_documents WHERE code LIKE ?', [stem + '%'])) {
      const suffix = String(row.code).slice(stem.length)
      if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix))
    }
    if (max > 0) {
      run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value',
        [key, period, max])
    }
  }
  return nextNumber(db, 'WB', period)
}

function documentRowOf(db, idInput) {
  return get(db, `SELECT ${DOCUMENT_COLUMNS}, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, b.code AS bom_code, b.name AS bom_name, b.version AS bom_version
    FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id
    LEFT JOIN boms b ON b.id = d.bom_id
    WHERE d.id = ?`, [int(idInput)])
}

function documentView(row) {
  if (!row) return null
  const view = { ...row }
  // 附件本体只走 GET /:id/file，列表与详情绝不能带出 base64
  delete view.file_data
  return {
    ...view,
    material_id: row.material_id === null || row.material_id === undefined ? null : Number(row.material_id),
    bom_id: row.bom_id === null || row.bom_id === undefined ? null : Number(row.bom_id),
    bom_code: text(row.bom_code),
    bom_name: text(row.bom_name),
    bom_version: text(row.bom_version),
    file_size: int(row.file_size),
    has_file: int(row.has_file) === 1,
    // 被未取消 / 未驳回的工程变更引用时不能删除，页面据此隐藏删除按钮并给出只读说明
    change_ref_count: int(row.change_ref_count),
    change_ref_number: text(row.change_ref_number),
    referenced: int(row.change_ref_count) > 0,
    doc_type_label: labelOf(DOC_TYPE_LABELS, row.doc_type),
    status_label: labelOf(DOC_STATUS_LABELS, row.status),
  }
}

function mustDocument(db, idInput) {
  const row = documentRowOf(db, idInput)
  if (!row) throw new Error('图文档不存在：' + text(idInput))
  return row
}

export function listPlmDocuments(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const materialIdRaw = text(input.materialId)
  if (materialIdRaw) {
    const materialId = int(materialIdRaw)
    if (materialId < 1) throw new Error('物料 ID 不合法：' + materialIdRaw)
    clauses.push('d.material_id = ?')
    params.push(materialId)
  }
  const docType = text(input.docType)
  if (docType) {
    if (!PLM_DOC_TYPES.includes(docType)) throw new Error('图文档类型不合法：' + docType)
    clauses.push('d.doc_type = ?')
    params.push(docType)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(d.code LIKE ? OR d.name LIKE ? OR d.file_name LIKE ? OR d.file_path LIKE ? OR d.owner LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push(like, like, like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN d.status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
      COALESCE(SUM(CASE WHEN d.status = 'released' THEN 1 ELSE 0 END), 0) AS released,
      COALESCE(SUM(CASE WHEN d.status = 'obsolete' THEN 1 ELSE 0 END), 0) AS obsolete,
      COALESCE(SUM(CASE WHEN d.doc_type = 'drawing' THEN 1 ELSE 0 END), 0) AS drawing,
      COALESCE(SUM(CASE WHEN d.doc_type = 'specification' THEN 1 ELSE 0 END), 0) AS specification,
      COALESCE(SUM(CASE WHEN d.doc_type = '3d' THEN 1 ELSE 0 END), 0) AS model3d,
      COALESCE(SUM(CASE WHEN d.doc_type = 'other' THEN 1 ELSE 0 END), 0) AS other
    FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id` + where, params)
  const status = text(input.status)
  if (status && !PLM_DOC_STATUSES.includes(status)) throw new Error('图文档状态不合法：' + status)
  const listWhere = status ? where + (where ? ' AND ' : ' WHERE ') + 'd.status = ?' : where
  const listParams = status ? [...params, status] : params
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(input.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id' + listWhere, listParams)
  const rows = all(db, `SELECT ${DOCUMENT_COLUMNS}, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, b.code AS bom_code, b.name AS bom_name, b.version AS bom_version
    FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id
    LEFT JOIN boms b ON b.id = d.bom_id` + listWhere +
    ' ORDER BY d.id DESC LIMIT ? OFFSET ?', [...listParams, pageSize, (page - 1) * pageSize])
  return {
    rows: rows.map(documentView),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: int(summaryRow ? summaryRow.total : 0),
      draft: int(summaryRow ? summaryRow.draft : 0),
      released: int(summaryRow ? summaryRow.released : 0),
      obsolete: int(summaryRow ? summaryRow.obsolete : 0),
      by_type: {
        drawing: int(summaryRow ? summaryRow.drawing : 0),
        specification: int(summaryRow ? summaryRow.specification : 0),
        '3d': int(summaryRow ? summaryRow.model3d : 0),
        other: int(summaryRow ? summaryRow.other : 0),
      },
    },
  }
}

export function getPlmDocument(db, idInput) {
  return { row: documentView(mustDocument(db, idInput)) }
}

export function createPlmDocument(db, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const name = text(body.name)
    if (!name) throw new Error('图文档名称不能为空。')
    const docType = docTypeOf(body.doc_type)
    // 版本缺省按 A 版登记，与表单只填名称/类型的最简用法兼容
    const version = text(body.version) ? versionOf(body.version, '图文档版本') : 'A'
    const material = materialOf(db, body.material_id)
    const bom = bomOf(db, body.bom_id)
    const effectiveDate = dateOf(body.effective_date, '生效日期')
    const owner = text(body.owner, actorNameOf(actor))
    const attachment = attachmentFieldsOf(body)
    let code = text(body.code)
    if (code) {
      if (!CODE_PATTERN.test(code)) {
        throw new Error('图文档编号只能包含字母、数字、点、下划线与短横线，最多 32 位：' + code)
      }
      if (get(db, 'SELECT id FROM plm_documents WHERE code = ?', [code])) throw new Error('图文档编号已存在：' + code)
    } else {
      code = nextPlmCode(db)
    }
    const at = nowStamp()
    const inserted = run(db, `INSERT INTO plm_documents
      (code, name, material_id, bom_id, doc_type, version, status, file_name, file_path,
        file_data, file_type, file_size, owner, effective_date, remark, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      code, name, material ? Number(material.id) : null, bom ? Number(bom.id) : null, docType, version,
      attachment ? attachment.file_name : text(body.file_name), text(body.file_path),
      attachment ? attachment.file_data : '', attachment ? attachment.file_type : '',
      attachment ? attachment.file_size : 0,
      owner, effectiveDate, text(body.remark), at, at,
    ])
    const documentId = Number(inserted.lastInsertRowid)
    // 新建即带附件时写入第一条文件版本快照（v1），后续替换与恢复都以它为起点
    const snapshot = attachment
      ? recordDocumentVersionSnapshot(db, documentId, {
        changeNote: text(body.change_note, '新建图文档附件'),
        createdBy: actorNameOf(actor),
      })
      : null
    return { row: documentView(documentRowOf(db, documentId)), version: snapshot }
  })
}

/**
 * 修改草稿图文档：编号、名称、物料、关联 BOM、类型、版本与文件信息都可改，状态只能走发布/作废动作。
 * 附件被替换、文件名变化或版本变化时追加一条文件版本快照；同一文档版本与同一附件内容重复保存按去重跳过。
 */
export function savePlmDocument(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustDocument(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿图文档可以修改（当前状态：' + labelOf(DOC_STATUS_LABELS, row.status) + '）。')
    }
    const name = body.name === undefined ? text(row.name) : text(body.name)
    if (!name) throw new Error('图文档名称不能为空。')
    const docType = body.doc_type === undefined ? text(row.doc_type) : docTypeOf(body.doc_type)
    const version = body.version === undefined ? text(row.version) : versionOf(body.version, '图文档版本')
    let materialId = row.material_id === null || row.material_id === undefined ? null : Number(row.material_id)
    if (body.material_id !== undefined) {
      const material = materialOf(db, body.material_id)
      materialId = material ? Number(material.id) : null
    }
    let bomId = row.bom_id === null || row.bom_id === undefined ? null : Number(row.bom_id)
    if (body.bom_id !== undefined) {
      const bom = bomOf(db, body.bom_id)
      bomId = bom ? Number(bom.id) : null
    }
    const effectiveDate = body.effective_date === undefined
      ? text(row.effective_date)
      : dateOf(body.effective_date, '生效日期')
    // 不传 file_data 表示保留原附件；传了则整体替换，附件元数据以解码结果为准
    const attachment = attachmentFieldsOf(body)
    const storedFile = attachment ? null : get(db, 'SELECT file_data FROM plm_documents WHERE id = ?', [Number(row.id)])
    const fileName = attachment
      ? attachment.file_name
      : (body.file_name === undefined ? text(row.file_name) : text(body.file_name))
    const filePath = body.file_path === undefined ? text(row.file_path) : text(body.file_path)
    const fileData = attachment ? attachment.file_data : text(storedFile && storedFile.file_data)
    const fileType = attachment ? attachment.file_type : text(row.file_type)
    const fileSize = attachment ? attachment.file_size : int(row.file_size)
    const owner = body.owner === undefined ? text(row.owner) : text(body.owner)
    const remark = body.remark === undefined ? text(row.remark) : text(body.remark)
    const code = body.code === undefined ? text(row.code) : text(body.code)
    if (!code) throw new Error('图文档编号不能为空。')
    if (!CODE_PATTERN.test(code)) throw new Error('图文档编号只能包含字母、数字、点、下划线与短横线，最多 32 位：' + code)
    const duplicate = get(db, 'SELECT id FROM plm_documents WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== Number(row.id)) throw new Error('图文档编号已存在：' + code)
    run(db, `UPDATE plm_documents SET code = ?, name = ?, material_id = ?, bom_id = ?, doc_type = ?, version = ?,
        file_name = ?, file_path = ?, file_data = ?, file_type = ?, file_size = ?,
        owner = ?, effective_date = ?, remark = ?, updated_at = ? WHERE id = ?`, [
      code, name, materialId, bomId, docType, version, fileName, filePath, fileData, fileType, fileSize,
      owner, effectiveDate, remark, nowStamp(), Number(row.id),
    ])
    // 附件替换 / 文件名变化 / 版本变化才进入版本链；自动说明按动作拼装，允许 body.change_note 覆盖
    const hasFileAfter = Boolean(text(fileData))
    const fileRenamed = hasFileAfter && text(row.file_name) !== fileName
    const versionChanged = text(row.version, 'A') !== version
    let snapshot = null
    if (attachment || fileRenamed || versionChanged) {
      const reasons = []
      if (attachment) reasons.push(int(row.has_file) ? '替换附件' : '上传附件')
      else if (fileRenamed) reasons.push('修改文件名')
      if (versionChanged) reasons.push('版本变更 ' + text(row.version, 'A') + '→' + version)
      snapshot = recordDocumentVersionSnapshot(db, Number(row.id), {
        changeNote: text(body.change_note) || reasons.join('；'),
        createdBy: actorNameOf(actor),
      })
    }
    return { row: documentView(documentRowOf(db, row.id)), version: snapshot }
  })
}

export function deletePlmDocument(db, idInput) {
  return transaction(db, () => {
    const row = mustDocument(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿图文档可以删除（当前状态：' + labelOf(DOC_STATUS_LABELS, row.status) + '）。')
    }
    const reference = get(db, `SELECT c.number FROM engineering_change_items i
      JOIN engineering_changes c ON c.id = i.change_id
      WHERE i.item_type = 'document' AND i.item_id = ? AND c.status NOT IN ('cancelled', 'rejected')
      ORDER BY c.id LIMIT 1`, [Number(row.id)])
    if (reference) throw new Error('图文档已被工程变更 ' + text(reference.number) + ' 引用，不能删除。')
    run(db, 'DELETE FROM plm_document_versions WHERE document_id = ?', [Number(row.id)])
    run(db, 'DELETE FROM plm_documents WHERE id = ?', [Number(row.id)])
    return { deleted: true, id: Number(row.id), code: text(row.code) }
  })
}

/** 发布：草稿 → 已发布，生效日期取 body、已有值或今天。 */
export function releasePlmDocument(db, idInput, input = {}) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustDocument(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿图文档可以发布（当前状态：' + labelOf(DOC_STATUS_LABELS, row.status) + '）。')
    }
    const effectiveDate = dateOf(body.effective_date, '生效日期') || text(row.effective_date) || today()
    run(db, "UPDATE plm_documents SET status = 'released', effective_date = ?, updated_at = ? WHERE id = ?",
      [effectiveDate, nowStamp(), Number(row.id)])
    return { row: documentView(documentRowOf(db, row.id)) }
  })
}

/** 作废：仅已发布图文档，保留记录与版本供追溯。 */
export function obsoletePlmDocument(db, idInput) {
  return transaction(db, () => {
    const row = mustDocument(db, idInput)
    if (text(row.status) !== 'released') {
      throw new Error('仅已发布图文档可以作废（当前状态：' + labelOf(DOC_STATUS_LABELS, row.status) + '）。')
    }
    run(db, "UPDATE plm_documents SET status = 'obsolete', updated_at = ? WHERE id = ?",
      [nowStamp(), Number(row.id)])
    return { row: documentView(documentRowOf(db, row.id)) }
  })
}

/** 读取附件：只返回文件名、类型、大小与 data URL，base64 本体不进入列表 / 详情响应。 */
export function getPlmDocumentFile(db, idInput) {
  const row = get(db, 'SELECT id, code, file_name, file_type, file_size, file_data FROM plm_documents WHERE id = ?', [int(idInput)])
  if (!row) throw new Error('图文档不存在：' + text(idInput))
  const data = text(row.file_data)
  if (!data) throw new Error('图文档「' + text(row.code) + '」没有上传附件。')
  const fileType = text(row.file_type)
  if (!ATTACHMENT_EXTENSIONS[fileType]) throw new Error('图文档附件的类型信息已损坏，请重新上传。')
  return {
    file_name: text(row.file_name),
    file_type: fileType,
    file_size: int(row.file_size),
    data_url: 'data:' + fileType + ';base64,' + data,
  }
}

/** 清除附件：仅草稿可清，保留文档元数据与路径；附件本体不进入任何响应。 */
export function clearPlmDocumentFile(db, idInput) {
  return transaction(db, () => {
    const row = mustDocument(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿图文档可以清除附件（当前状态：' + labelOf(DOC_STATUS_LABELS, row.status) + '）。')
    }
    if (!int(row.has_file)) throw new Error('图文档「' + text(row.code) + '」没有附件可清除。')
    run(db, "UPDATE plm_documents SET file_data = '', file_type = '', file_size = 0, updated_at = ? WHERE id = ?",
      [nowStamp(), Number(row.id)])
    return { row: documentView(documentRowOf(db, row.id)) }
  })
}

/** 读取图文档的文件字段与更新时间：版本快照只在这里取 base64，列表 / 详情永远不查 file_data。 */
function documentFileRowOf(db, idInput) {
  return get(db, `SELECT id, code, version, status, file_name, file_type, file_size, file_data, updated_at
    FROM plm_documents WHERE id = ?`, [int(idInput)])
}

/** 文件快照签名：文件名、类型、大小与 base64 内容全部一致才算同一份文件。 */
function documentFileSignatureOf(row) {
  const source = row && typeof row === 'object' ? row : {}
  return [text(source.file_name), text(source.file_type), int(source.file_size), text(source.file_data)].join('\u0000')
}

/** 文件版本号按快照写入顺序编号（v1 最早），历史行顺序不因之后追加而变化。 */
function fileNumberOf(db, documentId, versionRowId) {
  const rows = all(db, 'SELECT id FROM plm_document_versions WHERE document_id = ? ORDER BY created_at, id', [int(documentId)])
  const index = rows.findIndex((row) => int(row.id) === int(versionRowId))
  return index >= 0 ? index + 1 : 0
}

function insertDocumentVersionRow(db, doc, meta = {}) {
  const inserted = run(db, `INSERT INTO plm_document_versions
    (document_id, version, file_name, file_type, file_size, file_data, change_note, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    Number(doc.id), text(doc.version, 'A'), text(doc.file_name), text(doc.file_type),
    int(doc.file_size), text(doc.file_data), text(meta.changeNote), text(meta.createdBy),
    text(meta.createdAt) || nowStamp(),
  ])
  return Number(inserted.lastInsertRowid)
}

/**
 * 记录一条文件版本快照：只写有附件的图文档；最新快照的文档版本与文件内容都未变化时跳过。
 * force 用于恢复动作，即使恢复后的文件与最新快照一致也要留下一条恢复记录。
 */
function recordDocumentVersionSnapshot(db, idInput, options = {}) {
  const meta = options && typeof options === 'object' ? options : {}
  const doc = documentFileRowOf(db, idInput)
  if (!doc) return { recorded: false, deduped: false, id: 0, file_version: 0, error: '图文档不存在，未写入版本快照' }
  if (!text(doc.file_data)) return { recorded: false, deduped: false, id: 0, file_version: 0, skipped: true }
  const docVersion = text(doc.version, 'A')
  const latest = get(db, `SELECT id, version, file_name, file_type, file_size, file_data FROM plm_document_versions
    WHERE document_id = ? ORDER BY created_at DESC, id DESC LIMIT 1`, [Number(doc.id)])
  if (!meta.force && latest && text(latest.version) === docVersion &&
    documentFileSignatureOf(latest) === documentFileSignatureOf(doc)) {
    return {
      recorded: false, deduped: true, id: int(latest.id), version: docVersion,
      file_version: fileNumberOf(db, Number(doc.id), int(latest.id)),
    }
  }
  const id = insertDocumentVersionRow(db, doc, meta)
  return {
    recorded: true, deduped: false, id, version: docVersion,
    change_note: text(meta.changeNote),
    file_version: fileNumberOf(db, Number(doc.id), id),
  }
}

/**
 * 旧账套回填：有附件却没有任何版本记录的图文档，把当前附件补成第一条快照。
 * 回填结果落库后再次读取已有记录，天然幂等，不需要 app_meta 标记。
 */
function ensureDocumentVersionsBackfill(db, docRow) {
  const documentId = int(docRow.id)
  const existing = get(db, 'SELECT id FROM plm_document_versions WHERE document_id = ? LIMIT 1', [documentId])
  if (existing) return { backfilled: false, reason: '已有版本记录' }
  const doc = documentFileRowOf(db, documentId)
  if (!doc || !text(doc.file_data)) return { backfilled: false, reason: '无附件' }
  insertDocumentVersionRow(db, doc, {
    changeNote: '历史回填',
    createdBy: '系统',
    createdAt: text(doc.updated_at) || nowStamp(),
  })
  return { backfilled: true }
}

function documentVersionView(row, fileVersion, currentId, canRestore) {
  return {
    id: int(row.id),
    document_id: int(row.document_id),
    file_version: int(fileVersion),
    version: text(row.version, 'A'),
    file_name: text(row.file_name),
    file_type: text(row.file_type),
    file_size: int(row.file_size),
    change_note: text(row.change_note),
    created_by: text(row.created_by),
    created_at: text(row.created_at),
    is_current: int(row.id) === int(currentId),
    can_restore: Boolean(canRestore),
  }
}

/**
 * 文件版本列表：只回元数据与版本号，不回 base64；首次读取时给旧账套补一条当前附件快照。
 * file_version 按写入顺序从 1 递增，is_current 标记最新一条；仅草稿的 can_restore 为真。
 */
export function listDocumentVersions(db, idInput) {
  const doc = mustDocument(db, idInput)
  try {
    ensureDocumentVersionsBackfill(db, doc)
  } catch {
    // 回填失败不影响返回已有版本记录，下次读取会重新尝试
  }
  const rows = all(db, `SELECT id, document_id, version, file_name, file_type, file_size,
      change_note, created_by, created_at
    FROM plm_document_versions WHERE document_id = ? ORDER BY created_at DESC, id DESC`, [Number(doc.id)])
  const total = rows.length
  const currentId = total ? int(rows[0].id) : 0
  const canRestore = text(doc.status) === 'draft'
  return {
    document: {
      id: Number(doc.id),
      code: text(doc.code),
      name: text(doc.name),
      version: text(doc.version, 'A'),
      status: text(doc.status),
      status_label: labelOf(DOC_STATUS_LABELS, doc.status),
      has_file: int(doc.has_file) === 1,
      bom_id: doc.bom_id === null || doc.bom_id === undefined ? null : Number(doc.bom_id),
      bom_code: text(doc.bom_code),
      bom_name: text(doc.bom_name),
    },
    rows: rows.map((row, index) => documentVersionView(row, total - index, currentId, canRestore)),
    total,
    current_id: currentId,
    current_file_version: total,
    can_restore: canRestore,
  }
}

/** 下载历史版本文件：校验版本记录归属该图文档后返回 data URL，base64 只在这里出现。 */
export function getDocumentVersionFile(db, idInput, versionIdInput) {
  const doc = mustDocument(db, idInput)
  const row = get(db, 'SELECT * FROM plm_document_versions WHERE id = ?', [int(versionIdInput)])
  if (!row) throw new Error('版本记录不存在：' + text(versionIdInput))
  if (int(row.document_id) !== Number(doc.id)) throw new Error('版本记录不属于该图文档：' + text(versionIdInput))
  const data = text(row.file_data)
  if (!data) throw new Error('该版本没有保存附件文件，无法下载。')
  const fileType = text(row.file_type)
  if (!ATTACHMENT_EXTENSIONS[fileType]) throw new Error('版本记录的文件类型信息已损坏，请重新上传附件。')
  return {
    document_id: Number(doc.id),
    version_id: int(row.id),
    file_version: fileNumberOf(db, Number(doc.id), int(row.id)),
    version: text(row.version, 'A'),
    file_name: text(row.file_name),
    file_type: fileType,
    file_size: int(row.file_size),
    change_note: text(row.change_note),
    created_by: text(row.created_by),
    created_at: text(row.created_at),
    data_url: 'data:' + fileType + ';base64,' + data,
  }
}

/**
 * 恢复历史版本：仅草稿可恢复，把快照的附件、文档版本与文件名写回当前图文档，
 * 并强制追加一条「恢复历史版本 vN」快照留痕；历史版本全部保留，恢复动作由路由写审计。
 */
export function restoreDocumentVersion(db, idInput, versionIdInput, actor) {
  return transaction(db, () => {
    const doc = mustDocument(db, idInput)
    if (text(doc.status) !== 'draft') {
      throw new Error('仅草稿图文档可以恢复历史版本（当前状态：' + labelOf(DOC_STATUS_LABELS, doc.status) + '）。')
    }
    const row = get(db, 'SELECT * FROM plm_document_versions WHERE id = ?', [int(versionIdInput)])
    if (!row) throw new Error('版本记录不存在：' + text(versionIdInput))
    if (int(row.document_id) !== Number(doc.id)) throw new Error('版本记录不属于该图文档：' + text(versionIdInput))
    const data = text(row.file_data)
    if (!data) throw new Error('该版本没有保存附件文件，无法恢复。')
    const fileType = text(row.file_type)
    if (!ATTACHMENT_EXTENSIONS[fileType]) throw new Error('版本记录的文件类型信息已损坏，无法恢复。')
    const fileVersion = fileNumberOf(db, Number(doc.id), int(row.id))
    const version = text(row.version, 'A')
    run(db, `UPDATE plm_documents SET file_name = ?, file_type = ?, file_size = ?, file_data = ?, version = ?,
        updated_at = ? WHERE id = ?`, [
      text(row.file_name), fileType, int(row.file_size), data, version, nowStamp(), Number(doc.id),
    ])
    const snapshot = recordDocumentVersionSnapshot(db, Number(doc.id), {
      changeNote: '恢复历史版本 v' + fileVersion,
      createdBy: actorNameOf(actor),
      force: true,
    })
    return {
      row: documentView(documentRowOf(db, Number(doc.id))),
      source: {
        id: int(row.id), file_version: fileVersion, version,
        file_name: text(row.file_name), file_type: fileType, file_size: int(row.file_size),
        change_note: text(row.change_note), created_by: text(row.created_by), created_at: text(row.created_at),
      },
      restore: { id: snapshot.id, file_version: snapshot.file_version },
    }
  })
}

function bomRowOf(db, idInput) {
  return get(db, `SELECT b.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id WHERE b.id = ?`, [int(idInput)])
}

function bomLinesOf(db, bomId) {
  return all(db, `SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, m.category AS material_category
    FROM bom_lines l LEFT JOIN materials m ON m.id = l.material_id
    WHERE l.bom_id = ? ORDER BY l.id`, [int(bomId)])
}

/**
 * 按基准日在启用 BOM 中选出生效且生效日期最新的一版。
 *
 * 与 production.js effectiveBomOf 同一口径：只认 status='active' 且基准日落在生效区间内，
 * 生效日期最新优先、未设置生效日期的排在有日期版本之后；额外保留候选列表，用于
 * 「该成品全部版本都不生效」的中文 warning。草稿与停用版本不参与结构展开与反查。
 */
function effectiveBomCandidateOf(db, materialId, asOf) {
  const candidates = all(db, `SELECT * FROM boms WHERE material_id = ? AND status = 'active'
    ORDER BY CASE WHEN effective_from = '' THEN 1 ELSE 0 END, effective_from DESC, id DESC`, [int(materialId)])
  for (const row of candidates) {
    const info = bomEffectiveInfo(row, asOf)
    if (info.is_effective) return { bom: Object.assign(row, info), candidates }
  }
  return { bom: null, candidates }
}

/** 单版本生效状态的中文描述：用于全部不生效时的 warning，不代替宿主状态字段。 */
function versionHintOf(row, asOf) {
  const info = bomEffectiveInfo(row, asOf)
  if (info.effective_status === 'future') return info.effective_from + ' 起生效'
  if (info.effective_status === 'expired') return info.effective_to + ' 已失效'
  if (info.effective_status === 'unset') return '未设置生效日期'
  return '生效中'
}

function versionHintList(candidates, asOf) {
  return candidates.map((row) => text(row.code) + ' v' + text(row.version) + '（' + versionHintOf(row, asOf) + '）').join('、')
}

function pushWarning(warnings, message) {
  if (warnings && !warnings.includes(message)) warnings.push(message)
}

function expandBomChildren(db, parent, parentQty, level, chain, depthLimit, cycles, asOf, warnings) {
  const nodes = []
  for (const line of bomLinesOf(db, parent.id)) {
    const qty = Number(line.qty) || 0
    const totalQty = round2((Number(parentQty) || 0) * qty)
    const selection = line.material_id
      ? effectiveBomCandidateOf(db, line.material_id, asOf)
      : { bom: null, candidates: [] }
    const childBom = selection.bom
    if (!childBom && selection.candidates.length) {
      pushWarning(warnings, '子件「' + text(line.material_code) + ' ' + text(line.material_name) + '」的启用 BOM 在基准日 ' +
        asOf + ' 均未生效（' + versionHintList(selection.candidates, asOf) + '），已按物料叶子处理。')
    }
    const node = {
      id: childBom ? Number(childBom.id) : Number(line.material_id),
      bom_id: childBom ? Number(childBom.id) : null,
      material_id: Number(line.material_id),
      code: childBom ? text(childBom.code) : text(line.material_code),
      name: childBom ? text(childBom.name) : text(line.material_name),
      material_code: text(line.material_code),
      material_name: text(line.material_name),
      material_spec: text(line.material_spec),
      version: childBom ? text(childBom.version) : '',
      bom_version: childBom ? text(childBom.version) : '',
      effective_from: childBom ? text(childBom.effective_from) : '',
      effective_to: childBom ? text(childBom.effective_to) : '',
      effective_status: childBom ? text(childBom.effective_status) : '',
      status: childBom ? text(childBom.status) : '',
      qty,
      operation_seq: Number(line.operation_seq) || 0,
      total_qty: totalQty,
      scrap_rate: Number(line.scrap_rate) || 0,
      unit: text(line.material_unit),
      level,
      has_bom: Boolean(childBom),
      cycle: false,
      truncated: false,
      children: [],
    }
    if (childBom) {
      const childId = Number(childBom.id)
      if (chain.includes(childId)) {
        node.cycle = true
        cycles.push({ bom_id: childId, code: text(childBom.code), path: chain.slice() })
      } else if (level >= depthLimit) {
        node.truncated = true
      } else {
        node.children = expandBomChildren(db, childBom, totalQty, level + 1, [...chain, childId], depthLimit, cycles, asOf, warnings)
      }
    }
    nodes.push(node)
  }
  return nodes
}

/**
 * BOM 多级结构：根节点返回 BOM 行本身，children 逐层展开到没有生效 BOM 的物料叶子。
 * depth 默认 10、上限 20；asOf 为生效基准日（默认今天），子件在同成品的启用 BOM 中只认
 * 基准日生效且生效日期最新的一版，未生效 / 已失效版本不参与；循环数据在节点上标记 cycle
 * 并写入 cycles，不继续递归。根节点由 BOM id 显式指定，若它本身在基准日未生效、已停用或
 * 该成品另有生效版本，会在 warnings 中给出中文提示而不静默换版。
 */
export function bomTree(db, idInput, options = {}) {
  const root = bomRowOf(db, idInput)
  if (!root) throw new Error('BOM 不存在：' + text(idInput))
  const input = options && typeof options === 'object' ? options : {}
  const asOf = normalizeDate(input.asOf, '基准日期') || today()
  const depthLimit = Math.min(TREE_DEPTH_LIMIT, Math.max(1, int(input.depth, 10)))
  const cycles = []
  const warnings = []
  const rootInfo = bomEffectiveInfo(root, asOf)
  Object.assign(root, {
    as_of: asOf,
    bom_version: text(root.version),
    effective_status: rootInfo.effective_status,
    effective_label: rootInfo.effective_label,
    effective_from: rootInfo.effective_from,
    effective_to: rootInfo.effective_to,
    is_effective: rootInfo.is_effective,
  })
  if (text(root.status) !== 'active') {
    pushWarning(warnings, '所选 BOM「' + text(root.code) + '」当前为停用状态，结构仅供查看，不参与生产与选版。')
  }
  if (!rootInfo.is_effective) {
    pushWarning(warnings, '所选 BOM「' + text(root.code) + ' v' + text(root.version) + '」在基准日 ' + asOf + ' ' +
      rootInfo.effective_label + '，以下结构只按该 BOM 的用料展示。')
  }
  const rootSelection = root.material_id
    ? effectiveBomCandidateOf(db, root.material_id, asOf)
    : { bom: null, candidates: [] }
  if (rootSelection.bom) {
    if (Number(rootSelection.bom.id) !== Number(root.id)) {
      pushWarning(warnings, '该成品在基准日 ' + asOf + ' 生效的 BOM 为「' + text(rootSelection.bom.code) + ' v' +
        text(rootSelection.bom.version) + '」（' + versionHintOf(rootSelection.bom, asOf) + '）；当前展示的是所选 BOM，不参与选版。')
    }
  } else if (rootSelection.candidates.length) {
    pushWarning(warnings, '该成品的启用 BOM 在基准日 ' + asOf + ' 均未生效（' + versionHintList(rootSelection.candidates, asOf) + '）。')
  }
  const rootQty = Number(root.qty) > 0 ? Number(root.qty) : 1
  const children = expandBomChildren(db, root, rootQty, 1, [Number(root.id)], depthLimit, cycles, asOf, warnings)
  return {
    row: root,
    children,
    depth: depthLimit,
    cycles,
    as_of: asOf,
    bom_version: text(root.version),
    effective_status: rootInfo.effective_status,
    effective_from: rootInfo.effective_from,
    effective_to: rootInfo.effective_to,
    warnings,
  }
}

function whereUsedView(row, level, parent, asOf) {
  const info = bomEffectiveInfo(row, asOf)
  return {
    bom_id: Number(row.bom_id),
    code: text(row.code),
    name: text(row.name),
    version: text(row.version),
    bom_version: text(row.version),
    status: text(row.status),
    effective_status: info.effective_status,
    effective_label: info.effective_label,
    effective_from: info.effective_from,
    effective_to: info.effective_to,
    effective_as_of: asOf,
    material_id: row.material_id === null || row.material_id === undefined ? null : Number(row.material_id),
    material_code: text(row.material_code),
    material_name: text(row.material_name),
    used_material_id: Number(row.used_material_id),
    used_material_code: text(row.used_material_code),
    used_material_name: text(row.used_material_name),
    used_material_unit: text(row.used_material_unit),
    line_qty: Number(row.line_qty) || 0,
    scrap_rate: Number(row.scrap_rate) || 0,
    level,
    parent_bom_id: parent ? Number(parent.bom_id) : null,
    parent_bom: parent ? text(parent.code) : '',
  }
}

/**
 * 按成品归并反查候选，只保留基准日生效且生效日期最新的启用 BOM。
 *
 * 同一成品多个启用版本时只有被选中的那一版算「当前用途」，其余版本即使也用到该物料
 * 也不返回；成品存在启用 BOM 但全部未生效时写中文 warning，由调用方原样返回给页面。
 */
function selectedByProduct(db, rows, asOf, warnings) {
  const result = []
  const byProduct = new Map()
  for (const row of rows) {
    const productId = row.material_id === null || row.material_id === undefined ? 0 : Number(row.material_id)
    if (!byProduct.has(productId)) byProduct.set(productId, [])
    byProduct.get(productId).push(row)
  }
  for (const [productId, productRows] of byProduct) {
    if (!productId) continue
    const selection = effectiveBomCandidateOf(db, productId, asOf)
    if (!selection.bom) {
      if (selection.candidates.length) {
        pushWarning(warnings, '成品「' + text(productRows[0].material_code) + ' ' + text(productRows[0].material_name) +
          '」的启用 BOM 在基准日 ' + asOf + ' 均未生效（' + versionHintList(selection.candidates, asOf) + '），不参与反查。')
      }
      continue
    }
    const selected = productRows.find((row) => Number(row.bom_id) === Number(selection.bom.id))
    if (selected) result.push(selected)
  }
  result.sort((left, right) => {
    const leftKey = text(left.code) + '-' + Number(left.bom_id)
    const rightKey = text(right.code) + '-' + Number(right.bom_id)
    return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0
  })
  return result
}

/**
 * 多级反查：从直接使用该物料的生效 BOM 出发，沿其成品物料向上找父 BOM，逐级记录父单号。
 * 父 BOM 同样按基准日只认生效且生效日期最新的启用版本；已停用 / 未生效 / 已失效版本不参与，
 * 已访问集合同时承担循环防护。
 */
function ancestorBomRows(db, directRows, depthLimit, asOf, warnings) {
  const result = []
  const visited = new Set()
  for (const row of directRows) visited.add(Number(row.bom_id))
  let frontier = directRows
  for (let level = 2; level <= depthLimit; level += 1) {
    const next = []
    for (const child of frontier) {
      if (!child.material_id) continue
      const parents = all(db, `SELECT b.id AS bom_id, b.code, b.name, b.version, b.status,
          b.effective_from, b.effective_to, b.material_id,
          m.code AS material_code, m.name AS material_name,
          l.material_id AS used_material_id, l.qty AS line_qty, l.scrap_rate,
          lm.code AS used_material_code, lm.name AS used_material_name, lm.unit AS used_material_unit
        FROM bom_lines l JOIN boms b ON b.id = l.bom_id
        LEFT JOIN materials m ON m.id = b.material_id
        LEFT JOIN materials lm ON lm.id = l.material_id
        WHERE l.material_id = ? ORDER BY b.code, b.id`, [Number(child.material_id)])
      for (const parent of selectedByProduct(db, parents, asOf, warnings)) {
        const id = Number(parent.bom_id)
        if (visited.has(id)) continue
        visited.add(id)
        const row = whereUsedView(parent, level, child, asOf)
        next.push(row)
        result.push(row)
      }
    }
    if (!next.length) break
    frontier = next
  }
  return result
}

/**
 * BOM 反查：默认返回直接使用该物料的生效 BOM；multi 时继续向上追溯父 BOM，
 * 行内 level = 1 为直接使用，parent_bom 记录上一级 BOM 编号。bomId 限定只查单个 BOM。
 * asOf 为生效基准日（默认今天）：同一成品多个启用版本只保留基准日生效且生效日期最新的一版，
 * 未生效 / 已失效版本不参与；响应根返回 as_of 与中文 warnings。
 */
export function bomWhereUsed(db, options = {}) {
  const input = options && typeof options === 'object' ? options : {}
  const materialIdRaw = text(input.materialId)
  if (!materialIdRaw) throw new Error('请指定要反查的物料。')
  const materialId = int(materialIdRaw)
  if (materialId < 1) throw new Error('物料 ID 不合法：' + materialIdRaw)
  const material = get(db, 'SELECT id, code, name, spec, unit FROM materials WHERE id = ?', [materialId])
  if (!material) throw new Error('物料不存在：' + materialIdRaw)
  const asOf = normalizeDate(input.asOf, '基准日期') || today()
  const multi = input.multi === true || text(input.multi) === '1' || text(input.multi) === 'true'
  const warnings = []
  let scopeBom = null
  const bomIdRaw = text(input.bomId)
  if (bomIdRaw) {
    const bomId = int(bomIdRaw)
    if (bomId < 1) throw new Error('BOM ID 不合法：' + bomIdRaw)
    scopeBom = get(db, 'SELECT id, code FROM boms WHERE id = ?', [bomId])
    if (!scopeBom) throw new Error('BOM 不存在：' + bomIdRaw)
  }
  const clauses = ['l.material_id = ?']
  const params = [materialId]
  if (scopeBom) {
    clauses.push('l.bom_id = ?')
    params.push(Number(scopeBom.id))
  }
  const direct = all(db, `SELECT b.id AS bom_id, b.code, b.name, b.version, b.status,
      b.effective_from, b.effective_to, b.material_id,
      m.code AS material_code, m.name AS material_name,
      l.material_id AS used_material_id, l.qty AS line_qty, l.scrap_rate,
      lm.code AS used_material_code, lm.name AS used_material_name, lm.unit AS used_material_unit
    FROM bom_lines l JOIN boms b ON b.id = l.bom_id
    LEFT JOIN materials m ON m.id = b.material_id
    LEFT JOIN materials lm ON lm.id = l.material_id
    WHERE ` + clauses.join(' AND ') + ' ORDER BY b.code, b.id', params)
  let rows = []
  if (scopeBom) {
    // 指定单个 BOM 时以显式范围为线索，但仍要求它本身在基准日生效，否则不返回并提示
    const scoped = direct.filter((row) => Number(row.bom_id) === Number(scopeBom.id))
    const scopedRow = scoped[0] || null
    if (scopedRow) {
      const info = bomEffectiveInfo(scopedRow, asOf)
      if (text(scopedRow.status) !== 'active') {
        pushWarning(warnings, '指定 BOM「' + text(scopedRow.code) + '」已停用，不参与反查。')
      } else if (!info.is_effective) {
        pushWarning(warnings, '指定 BOM「' + text(scopedRow.code) + '」在基准日 ' + asOf + ' ' +
          info.effective_label + '（' + versionHintOf(scopedRow, asOf) + '），不参与反查。')
      } else {
        rows = scoped.map((row) => whereUsedView(row, 1, null, asOf))
      }
    }
  } else {
    const directRows = selectedByProduct(db, direct, asOf, warnings)
    rows = directRows.map((row) => whereUsedView(row, 1, null, asOf))
    if (multi) rows.push(...ancestorBomRows(db, directRows, WHERE_USED_DEPTH_LIMIT, asOf, warnings))
  }
  return {
    material: {
      id: Number(material.id),
      code: text(material.code),
      name: text(material.name),
      spec: text(material.spec),
      unit: text(material.unit),
    },
    multi: Boolean(multi),
    rows,
    total: rows.length,
    as_of: asOf,
    warnings,
  }
}

/**
 * 图文档演示数据：1 份 FG-CTRL-101 装配图（已发布）。
 * 缺演示物料时整体跳过且不落标记，旧账套补齐物料后再次打开会自动补种子。
 */
export function ensurePlmSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'plm_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const material = get(db, "SELECT * FROM materials WHERE code = 'FG-CTRL-101'")
  if (!material) return { seeded: false, reason: '缺少演示物料' }
  const document = {
    code: 'WB-202612-0001',
    name: '智能控制柜装配图',
    material_id: Number(material.id),
    doc_type: 'drawing',
    version: 'A',
    status: 'released',
    file_name: 'FG-CTRL-101-装配图.pdf',
    file_path: 'drawings/FG-CTRL-101-装配图.pdf',
    owner: '王磊',
    effective_date: '2026-12-01',
    remark: '控制柜总装配图，含门板、安装板与线束走向',
    created_at: '2026-12-01 09:30:00',
    updated_at: '2026-12-01 09:30:00',
  }
  return transaction(db, () => {
    let added = 0
    if (!get(db, 'SELECT id FROM plm_documents WHERE code = ?', [document.code])) {
      run(db, `INSERT INTO plm_documents
        (code, name, material_id, doc_type, version, status, file_name, file_path, owner, effective_date, remark, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        document.code, document.name, document.material_id, document.doc_type, document.version,
        document.status, document.file_name, document.file_path, document.owner,
        document.effective_date, document.remark, document.created_at, document.updated_at,
      ])
      added += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('plm_seed', '1')")
    return { seeded: added > 0, documents: added }
  })
}
