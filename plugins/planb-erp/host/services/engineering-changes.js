/**
 * 工程变更服务：ECN 设计变更通知 / ECO 工程变更单。
 *
 * 变更单先登记受影响对象，再走 草稿 → 审批中 → 已批准或已驳回 → 已应用或已取消 的状态机：
 * 提交与审批只改状态，应用动作在事务内把 BOM 版本与图文档版本落到业务表，物料明细只登记
 * 影响范围。已应用、已驳回与已取消不再接受修改，应用前校验当前状态与生效日期；生效日期
 * 晚于今天的变更拒绝提前应用（否则会把当前生效 BOM 提前改成未生效），需到生效日再应用。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, run, text, today, transaction,
} from './common.js'
import { actorNameOf, versionOf } from './plm.js'
import { recordBomSnapshot } from './boms.js'

export const ENGINEERING_CHANGE_TYPES = ['ECN', 'ECO']
export const ENGINEERING_CHANGE_STATUSES = ['draft', 'reviewing', 'approved', 'rejected', 'applied', 'cancelled']
export const ENGINEERING_ITEM_TYPES = ['bom', 'material', 'document']

const TYPE_LABELS = {
  ECN: '设计变更通知',
  ECO: '工程变更单',
}

const STATUS_LABELS = {
  draft: '草稿',
  reviewing: '审批中',
  approved: '已批准',
  rejected: '已驳回',
  applied: '已应用',
  cancelled: '已取消',
}

const ITEM_TYPE_LABELS = {
  bom: 'BOM',
  material: '物料',
  document: '图文档',
}

/** 变更类型、状态与受影响对象字典：客户端页签、抽屉与过滤器共用一份标签。 */
export const ENGINEERING_META = {
  types: ENGINEERING_CHANGE_TYPES.map((id) => ({ id, label: TYPE_LABELS[id] })),
  statuses: ENGINEERING_CHANGE_STATUSES.map((id) => ({ id, label: STATUS_LABELS[id] })),
  itemTypes: ENGINEERING_ITEM_TYPES.map((id) => ({ id, label: ITEM_TYPE_LABELS[id] })),
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function labelOf(map, key) {
  return map[text(key)] || text(key)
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

function typeOf(input) {
  const value = text(input, 'ECN').toUpperCase()
  if (!ENGINEERING_CHANGE_TYPES.includes(value)) {
    throw new Error('变更类型不合法：' + value + '（可选 ECN / ECO）')
  }
  return value
}

function materialOf(db, input) {
  const raw = text(input)
  if (!raw) return null
  const id = int(raw)
  if (id < 1) throw new Error('物料 ID 不合法：' + raw)
  const row = get(db, 'SELECT id, code, name FROM materials WHERE id = ?', [id])
  if (!row) throw new Error('物料不存在：' + raw)
  return row
}

function changeRowOf(db, idInput) {
  return get(db, `SELECT c.*, m.code AS material_code, m.name AS material_name,
      (SELECT COUNT(*) FROM engineering_change_items i WHERE i.change_id = c.id) AS item_count
    FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id
    WHERE c.id = ?`, [int(idInput)])
}

/**
 * 应用窗口判定：已批准且生效日期不晚于今天才可应用。
 *
 * 未来生效的变更提前应用会把目标 BOM 的生效日期写成未来，导致当前生效 BOM 提前变为
 * 未生效，因此服务层与应用窗口都按「到生效日再应用」处理；未到期时给中文原因供页面展示。
 */
function applyWindowOf(row) {
  const currentDate = today()
  const effectiveDate = text(row && row.effective_date)
  const reached = !effectiveDate || effectiveDate <= currentDate
  const status = text(row && row.status)
  let blockedReason = ''
  if (status === 'approved' && !reached) {
    blockedReason = '生效日期 ' + effectiveDate + ' 尚未到（今天 ' + currentDate +
      '），未来生效变更需到生效日再应用，不能提前应用。'
  }
  return {
    effective_reached: reached,
    apply_allowed: status === 'approved' && reached,
    apply_blocked_reason: blockedReason,
  }
}

function changeView(row) {
  if (!row) return null
  return {
    ...row,
    material_id: row.material_id === null || row.material_id === undefined ? null : Number(row.material_id),
    type_label: labelOf(TYPE_LABELS, row.type),
    status_label: labelOf(STATUS_LABELS, row.status),
    ...applyWindowOf(row),
  }
}

function mustChange(db, idInput) {
  const row = changeRowOf(db, idInput)
  if (!row) throw new Error('工程变更不存在：' + text(idInput))
  return row
}

/** 变更对象解析：BOM / 物料 / 图文档必须在相应表中存在，返回表内摘要供明细展示。 */
function targetOf(db, itemType, itemId) {
  if (itemType === 'bom') {
    const row = get(db, 'SELECT id, code, name, version, status FROM boms WHERE id = ?', [itemId])
    if (!row) throw new Error('BOM 不存在：' + itemId)
    return row
  }
  if (itemType === 'material') {
    const row = get(db, 'SELECT id, code, name, status FROM materials WHERE id = ?', [itemId])
    if (!row) throw new Error('物料不存在：' + itemId)
    return row
  }
  const row = get(db, 'SELECT id, code, name, version, status FROM plm_documents WHERE id = ?', [itemId])
  if (!row) throw new Error('图文档不存在：' + itemId)
  return row
}

/** 图文档当前文件版本数：按 plm_document_versions 快照条数计，无附件时为 0。 */
function fileVersionNumberOf(db, documentId) {
  const row = get(db, 'SELECT COUNT(*) AS n FROM plm_document_versions WHERE document_id = ?', [int(documentId)])
  return int(row ? row.n : 0)
}

function itemView(db, item) {
  const view = {
    ...item,
    item_type_label: labelOf(ITEM_TYPE_LABELS, item.item_type),
    exists: false,
    item_name: '',
    item_spec: '',
    current_version: '',
    item_status: '',
    material_code: '',
    material_name: '',
    file_name: '',
    file_type: '',
    file_size: 0,
    has_file: false,
    file_version: 0,
  }
  if (item.item_type === 'bom') {
    const row = get(db, 'SELECT name, version, status FROM boms WHERE id = ?', [Number(item.item_id)])
    if (row) Object.assign(view, { exists: true, item_name: text(row.name), current_version: text(row.version), item_status: text(row.status) })
  } else if (item.item_type === 'material') {
    const row = get(db, 'SELECT name, spec, status FROM materials WHERE id = ?', [Number(item.item_id)])
    if (row) Object.assign(view, { exists: true, item_name: text(row.name), item_spec: text(row.spec), item_status: text(row.status) })
  } else if (item.item_type === 'document') {
    // 图文档明细带出关联物料与文件信息：详情与打印需要展示图纸变更前后的版本、文件名与文件版本
    const row = get(db, `SELECT d.name, d.version, d.status, d.file_name, d.file_type, d.file_size,
        d.material_id, m.code AS material_code, m.name AS material_name,
        CASE WHEN length(d.file_data) > 0 THEN 1 ELSE 0 END AS has_file
      FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id WHERE d.id = ?`, [Number(item.item_id)])
    if (row) Object.assign(view, {
      exists: true,
      item_name: text(row.name),
      current_version: text(row.version),
      item_status: text(row.status),
      material_code: text(row.material_code),
      material_name: text(row.material_name),
      file_name: text(row.file_name),
      file_type: text(row.file_type),
      file_size: int(row.file_size),
      has_file: int(row.has_file) === 1,
      file_version: fileVersionNumberOf(db, Number(item.item_id)),
    })
  }
  return view
}

function itemsOf(db, changeId) {
  return all(db, 'SELECT * FROM engineering_change_items WHERE change_id = ? ORDER BY id', [int(changeId)])
    .map((item) => itemView(db, item))
}

export function getEngineeringChange(db, idInput) {
  const row = mustChange(db, idInput)
  return { row: changeView(row), items: itemsOf(db, row.id) }
}

export function listEngineeringChanges(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const type = text(input.type).toUpperCase()
  if (type) {
    if (!ENGINEERING_CHANGE_TYPES.includes(type)) throw new Error('变更类型不合法：' + text(input.type))
    clauses.push('c.type = ?')
    params.push(type)
  }
  const materialIdRaw = text(input.materialId)
  if (materialIdRaw) {
    const materialId = int(materialIdRaw)
    if (materialId < 1) throw new Error('物料 ID 不合法：' + materialIdRaw)
    clauses.push('c.material_id = ?')
    params.push(materialId)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(c.number LIKE ? OR c.title LIKE ? OR c.reason LIKE ? OR c.description LIKE ? OR c.applicant LIKE ? OR c.reviewer LIKE ? OR c.review_comment LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push(like, like, like, like, like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN c.status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
      COALESCE(SUM(CASE WHEN c.status = 'reviewing' THEN 1 ELSE 0 END), 0) AS reviewing,
      COALESCE(SUM(CASE WHEN c.status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
      COALESCE(SUM(CASE WHEN c.status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected,
      COALESCE(SUM(CASE WHEN c.status = 'applied' THEN 1 ELSE 0 END), 0) AS applied,
      COALESCE(SUM(CASE WHEN c.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
      COALESCE(SUM(CASE WHEN c.type = 'ECN' THEN 1 ELSE 0 END), 0) AS ecn,
      COALESCE(SUM(CASE WHEN c.type = 'ECO' THEN 1 ELSE 0 END), 0) AS eco
    FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id` + where, params)
  const status = text(input.status)
  if (status && !ENGINEERING_CHANGE_STATUSES.includes(status)) throw new Error('变更状态不合法：' + status)
  const listWhere = status ? where + (where ? ' AND ' : ' WHERE ') + 'c.status = ?' : where
  const listParams = status ? [...params, status] : params
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(input.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id' + listWhere, listParams)
  const rows = all(db, `SELECT c.*, m.code AS material_code, m.name AS material_name,
      (SELECT COUNT(*) FROM engineering_change_items i WHERE i.change_id = c.id) AS item_count
    FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id` + listWhere +
    ' ORDER BY c.id DESC LIMIT ? OFFSET ?', [...listParams, pageSize, (page - 1) * pageSize])
  return {
    rows: rows.map(changeView),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: int(summaryRow ? summaryRow.total : 0),
      draft: int(summaryRow ? summaryRow.draft : 0),
      reviewing: int(summaryRow ? summaryRow.reviewing : 0),
      approved: int(summaryRow ? summaryRow.approved : 0),
      rejected: int(summaryRow ? summaryRow.rejected : 0),
      applied: int(summaryRow ? summaryRow.applied : 0),
      cancelled: int(summaryRow ? summaryRow.cancelled : 0),
      by_type: {
        ECN: int(summaryRow ? summaryRow.ecn : 0),
        ECO: int(summaryRow ? summaryRow.eco : 0),
      },
    },
  }
}

/** 变更明细校验：至少一项；类型只能是 bom / material / document；对象必须存在且不重复。 */
function normalizeItems(db, inputs) {
  const list = Array.isArray(inputs) ? inputs : []
  if (!list.length) throw new Error('请至少填写一项受影响的 BOM、物料或图文档。')
  const seen = new Set()
  const items = []
  for (let index = 0; index < list.length; index += 1) {
    const body = list[index] && typeof list[index] === 'object' ? list[index] : {}
    const itemType = text(body.item_type, text(body.itemType))
    if (!ENGINEERING_ITEM_TYPES.includes(itemType)) {
      throw new Error('第 ' + (index + 1) + ' 行变更对象类型不合法：' + (itemType || '未填写') + '（可选 bom / material / document）')
    }
    const itemIdRaw = body.item_id === undefined ? body.itemId : body.item_id
    const itemId = int(itemIdRaw)
    if (itemId < 1) throw new Error('第 ' + (index + 1) + ' 行变更对象 ID 不合法：' + text(itemIdRaw))
    const key = itemType + ':' + itemId
    if (seen.has(key)) throw new Error('第 ' + (index + 1) + ' 行变更对象重复：' + itemType + '#' + itemId)
    seen.add(key)
    const target = targetOf(db, itemType, itemId)
    const oldVersion = text(body.old_version, text(body.oldVersion)) || text(target.version)
    const newVersionRaw = text(body.new_version, text(body.newVersion))
    let newVersion = ''
    if (itemType === 'material') {
      // 物料只登记影响范围，不要求目标版本
      newVersion = newVersionRaw
    } else {
      newVersion = versionOf(newVersionRaw, '第 ' + (index + 1) + ' 行目标版本')
      if (text(oldVersion) && text(oldVersion) === newVersion) {
        throw new Error('第 ' + (index + 1) + ' 行目标版本必须与原版本不同：' + text(target.code))
      }
    }
    items.push({
      item_type: itemType,
      item_id: Number(target.id),
      item_code: text(target.code),
      old_version: text(oldVersion),
      new_version: newVersion,
      change_note: text(body.change_note, text(body.changeNote)),
    })
  }
  return items
}

function insertItems(db, changeId, items) {
  for (const item of items) {
    run(db, `INSERT INTO engineering_change_items
      (change_id, item_type, item_id, item_code, old_version, new_version, change_note, applied_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, '')`, [
      int(changeId), item.item_type, item.item_id, item.item_code,
      item.old_version, item.new_version, item.change_note,
    ])
  }
}

export function createEngineeringChange(db, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const title = text(body.title)
    if (!title) throw new Error('变更标题不能为空。')
    const type = typeOf(body.type)
    const material = materialOf(db, body.material_id)
    const effectiveDate = dateOf(body.effective_date, '生效日期')
    if (!effectiveDate) throw new Error('请填写变更生效日期。')
    const items = normalizeItems(db, body.items)
    const number = nextDocumentNumber(db, 'engineering_changes', 'ECN', periodOfDate(today()))
    const at = nowStamp()
    const inserted = run(db, `INSERT INTO engineering_changes
      (number, title, type, material_id, reason, description, applicant, status, effective_date,
        reviewer, reviewed_at, review_comment, applied_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, '', NULL, '', NULL, ?, ?)`, [
      number, title, type, material ? Number(material.id) : null, text(body.reason), text(body.description),
      text(body.applicant, actorNameOf(actor)), effectiveDate, at, at,
    ])
    const id = Number(inserted.lastInsertRowid)
    insertItems(db, id, items)
    return getEngineeringChange(db, id)
  })
}

/** 修改草稿：未传 items 时保留原明细，传了则整组替换。 */
export function saveEngineeringChange(db, idInput, input = {}) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿工程变更可以修改（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    const title = body.title === undefined ? text(row.title) : text(body.title)
    if (!title) throw new Error('变更标题不能为空。')
    const type = body.type === undefined ? text(row.type) : typeOf(body.type)
    let materialId = row.material_id === null || row.material_id === undefined ? null : Number(row.material_id)
    if (body.material_id !== undefined) {
      const material = materialOf(db, body.material_id)
      materialId = material ? Number(material.id) : null
    }
    const effectiveDate = body.effective_date === undefined
      ? text(row.effective_date)
      : dateOf(body.effective_date, '生效日期')
    if (!effectiveDate) throw new Error('请填写变更生效日期。')
    const reason = body.reason === undefined ? text(row.reason) : text(body.reason)
    const description = body.description === undefined ? text(row.description) : text(body.description)
    let items = null
    if (body.items !== undefined) items = normalizeItems(db, body.items)
    run(db, `UPDATE engineering_changes SET title = ?, type = ?, material_id = ?, reason = ?, description = ?,
        effective_date = ?, updated_at = ? WHERE id = ?`, [
      title, type, materialId, reason, description, effectiveDate, nowStamp(), Number(row.id),
    ])
    if (items) {
      run(db, 'DELETE FROM engineering_change_items WHERE change_id = ?', [Number(row.id)])
      insertItems(db, Number(row.id), items)
    }
    return getEngineeringChange(db, row.id)
  })
}

export function deleteEngineeringChange(db, idInput) {
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿工程变更可以删除（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    run(db, 'DELETE FROM engineering_change_items WHERE change_id = ?', [Number(row.id)])
    run(db, 'DELETE FROM engineering_changes WHERE id = ?', [Number(row.id)])
    return { deleted: true, id: Number(row.id), number: text(row.number) }
  })
}

export function submitEngineeringChange(db, idInput) {
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿工程变更可以提交审批（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    const count = get(db, 'SELECT COUNT(*) AS n FROM engineering_change_items WHERE change_id = ?', [Number(row.id)])
    if (!count || int(count.n) < 1) throw new Error('工程变更没有受影响对象，不能提交审批。')
    run(db, "UPDATE engineering_changes SET status = 'reviewing', updated_at = ? WHERE id = ?",
      [nowStamp(), Number(row.id)])
    return getEngineeringChange(db, row.id)
  })
}

export function approveEngineeringChange(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'reviewing') {
      throw new Error('仅审批中的工程变更可以批准（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    const comment = text(body.comment, text(body.review_comment))
    const at = nowStamp()
    run(db, `UPDATE engineering_changes
      SET status = 'approved', reviewer = ?, reviewed_at = ?, review_comment = ?, updated_at = ?
      WHERE id = ?`, [actorNameOf(actor), at, comment, at, Number(row.id)])
    return getEngineeringChange(db, row.id)
  })
}

export function rejectEngineeringChange(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'reviewing') {
      throw new Error('仅审批中的工程变更可以驳回（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    const reason = text(body.reason, text(body.comment))
    if (!reason) throw new Error('请填写驳回原因。')
    const at = nowStamp()
    run(db, `UPDATE engineering_changes
      SET status = 'rejected', reviewer = ?, reviewed_at = ?, review_comment = ?, updated_at = ?
      WHERE id = ?`, [actorNameOf(actor), at, reason, at, Number(row.id)])
    return getEngineeringChange(db, row.id)
  })
}

/** 取消：草稿、审批中与已批准未应用的变更可以取消，已应用与已决策关闭的不再接受。 */
export function cancelEngineeringChange(db, idInput, input = {}) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    const status = text(row.status)
    if (!['draft', 'reviewing', 'approved'].includes(status)) {
      throw new Error('当前状态不能取消（' + labelOf(STATUS_LABELS, status) + '）。')
    }
    const reason = text(body.reason, text(body.comment))
    const at = nowStamp()
    if (reason) {
      run(db, "UPDATE engineering_changes SET status = 'cancelled', review_comment = ?, updated_at = ? WHERE id = ?",
        [reason, at, Number(row.id)])
    } else {
      run(db, "UPDATE engineering_changes SET status = 'cancelled', updated_at = ? WHERE id = ?",
        [at, Number(row.id)])
    }
    return getEngineeringChange(db, row.id)
  })
}

/** 版本序号：单字母 A/B/.../AA 与纯数字版本可比较大小，其余格式返回 null 只做格式校验。 */
function versionRankOf(version) {
  const value = text(version).toUpperCase()
  if (/^[A-Z]{1,3}$/.test(value)) {
    let rank = 0
    for (const char of value) rank = rank * 26 + (char.charCodeAt(0) - 64)
    return rank
  }
  if (/^\d{1,6}$/.test(value)) return Number(value)
  return null
}

/**
 * 图文档变更应用校验：目标文档必须存在且未作废，登记的原版本必须仍是当前版本，
 * 目标版本必须合法且为升级方向（单字母 / 纯数字版本可比较时拒绝降级）。
 * 返回目标文档行、当前版本与目标版本，供应用动作更新版本与写文件版本快照。
 */
function prepareDocumentChange(db, item) {
  const target = get(db, `SELECT id, code, name, version, status, file_name, file_type, file_size,
      CASE WHEN length(file_data) > 0 THEN 1 ELSE 0 END AS has_file
    FROM plm_documents WHERE id = ?`, [Number(item.item_id)])
  if (!target) throw new Error('受影响的图文档已不存在：' + text(item.item_code))
  if (text(target.status) === 'obsolete') {
    throw new Error('图文档「' + text(target.code) + '」已作废，不能应用变更。')
  }
  const currentVersion = text(target.version, 'A')
  const targetVersion = versionOf(item.new_version, '图文档「' + text(target.code) + '」目标版本')
  const oldVersion = text(item.old_version)
  if (oldVersion && oldVersion !== currentVersion) {
    throw new Error('图文档「' + text(target.code) + '」当前版本已变为 v' + currentVersion +
      '，与变更登记的原版本 v' + oldVersion + ' 不一致，请重新登记工程变更后再应用。')
  }
  if (currentVersion === targetVersion) {
    throw new Error('图文档「' + text(target.code) + '」当前已是目标版本 v' + targetVersion + '，无需重复应用。')
  }
  const currentRank = versionRankOf(currentVersion)
  const targetRank = versionRankOf(targetVersion)
  if (currentRank !== null && targetRank !== null && targetRank <= currentRank) {
    throw new Error('图文档「' + text(target.code) + '」目标版本 v' + targetVersion +
      ' 不能低于或等于当前版本 v' + currentVersion + '，工程变更只允许版本升级。')
  }
  return { target, currentVersion, targetVersion }
}

/** 图文档文件版本快照：文档已有附件时，版本升级后追加一条文件版本，供历史下载与追溯。 */
function appendDocumentFileVersion(db, docId, meta = {}) {
  const doc = get(db, `SELECT id, code, version, file_name, file_type, file_size, file_data
    FROM plm_documents WHERE id = ?`, [Number(docId)])
  if (!doc || !text(doc.file_data)) return null
  const inserted = run(db, `INSERT INTO plm_document_versions
    (document_id, version, file_name, file_type, file_size, file_data, change_note, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    Number(doc.id), text(doc.version, 'A'), text(doc.file_name), text(doc.file_type),
    int(doc.file_size), text(doc.file_data), text(meta.changeNote), text(meta.createdBy),
    text(meta.createdAt) || nowStamp(),
  ])
  return {
    id: Number(inserted.lastInsertRowid),
    file_version: fileVersionNumberOf(db, Number(doc.id)),
  }
}

/**
 * 应用变更：仅已批准且生效日期不晚于今天才可应用，且在事务内完成全部对象更新。
 * BOM 更新版本/状态/生效日期与审批人；图文档更新版本并置为已发布；物料只登记不修改。
 * 生效日期晚于今天的变更拒绝提前应用，避免把目标 BOM 的生效日期写成未来、使当前生效
 * BOM 提前变为未生效；任一对象缺失或缺少目标版本时整体回滚，变更保持已批准状态。
 */
export function applyEngineeringChange(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'approved') {
      throw new Error('仅已批准的工程变更可以应用（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
    }
    const effectiveDate = dateOf(body.effective_date, '生效日期') || dateOf(row.effective_date, '生效日期')
    if (!effectiveDate) throw new Error('工程变更缺少生效日期，不能应用。')
    const currentDate = today()
    if (effectiveDate > currentDate) {
      throw new Error('工程变更「' + text(row.number) + '」的生效日期为 ' + effectiveDate + '，晚于今天 ' + currentDate +
        '，不能提前应用：未来生效变更需到生效日再应用，避免当前生效 BOM 被提前改为未生效。')
    }
    const items = all(db, 'SELECT * FROM engineering_change_items WHERE change_id = ? ORDER BY id', [Number(row.id)])
    if (!items.length) throw new Error('工程变更没有受影响对象，不能应用。')
    const who = actorNameOf(actor)
    const at = nowStamp()
    const applied = { boms: 0, documents: 0, document_files: 0, materials: 0 }
    for (const item of items) {
      const itemType = text(item.item_type)
      const targetVersion = text(item.new_version)
      if (itemType === 'bom') {
        const target = get(db, 'SELECT id, code FROM boms WHERE id = ?', [Number(item.item_id)])
        if (!target) throw new Error('受影响的 BOM 已不存在：' + text(item.item_code))
        if (!targetVersion) throw new Error('BOM 变更缺少目标版本：' + text(item.item_code))
        run(db, `UPDATE boms SET version = ?, status = 'active', effective_from = ?, approved_by = ?, approved_at = ?
          WHERE id = ?`, [targetVersion, effectiveDate, who, at, Number(target.id)])
        // 版本落库后补一条快照：与 BOM 保存共用同一套去重规则，快照失败不阻断变更应用
        recordBomSnapshot(db, target.id, {
          changeReason: '工程变更 ' + text(row.number) + ' 应用：' + (text(item.change_note) || 'BOM 版本升级'),
          changeId: Number(row.id),
          createdBy: who,
        })
        applied.boms += 1
      } else if (itemType === 'document') {
        // 图纸变更：校验原版本 / 目标版本与文件版本后把版本落到图文档并置为已发布；
        // 有附件的文档同时追加一条文件版本快照，历史文件仍可下载追溯
        const prepared = prepareDocumentChange(db, item)
        run(db, `UPDATE plm_documents SET version = ?,
            status = 'released',
            effective_date = CASE WHEN effective_date = '' THEN ? ELSE effective_date END,
            updated_at = ? WHERE id = ?`, [prepared.targetVersion, effectiveDate, at, Number(prepared.target.id)])
        const fileVersion = appendDocumentFileVersion(db, prepared.target.id, {
          changeNote: '工程变更 ' + text(row.number) + ' 应用：版本 ' +
            prepared.currentVersion + '→' + prepared.targetVersion,
          createdBy: who,
          createdAt: at,
        })
        if (fileVersion) applied.document_files += 1
        applied.documents += 1
      } else if (itemType === 'material') {
        applied.materials += 1
      } else {
        throw new Error('变更明细类型不合法：' + (itemType || '未填写'))
      }
      run(db, 'UPDATE engineering_change_items SET applied_at = ? WHERE id = ?', [at, Number(item.id)])
    }
    run(db, "UPDATE engineering_changes SET status = 'applied', applied_at = ?, updated_at = ? WHERE id = ?",
      [at, at, Number(row.id)])
    return { ...getEngineeringChange(db, row.id), applied }
  })
}

/**
 * 工程变更演示数据：1 条审批中的 ECN，把 BOM-CTRL-01 的 A 版升级到 B 版。
 * 缺演示 BOM 时整体跳过且不落标记，旧账套补齐 BOM 后再次打开会自动补种子。
 */
export function ensureEngineeringChangeSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'engineering_change_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const bom = get(db, "SELECT * FROM boms WHERE code = 'BOM-CTRL-01'")
  if (!bom) return { seeded: false, reason: '缺少演示 BOM' }
  const product = get(db, 'SELECT id FROM materials WHERE id = ?', [Number(bom.material_id)])
  const number = 'ECN-202612-0001'
  return transaction(db, () => {
    let added = 0
    if (!get(db, 'SELECT id FROM engineering_changes WHERE number = ?', [number])) {
      const inserted = run(db, `INSERT INTO engineering_changes
        (number, title, type, material_id, reason, description, applicant, status, effective_date,
          reviewer, reviewed_at, review_comment, applied_at, created_at, updated_at)
        VALUES (?, ?, 'ECN', ?, ?, ?, ?, 'reviewing', ?, '', NULL, '', NULL, ?, ?)`, [
        number,
        '控制柜散热方案变更（风冷升级）',
        product ? Number(product.id) : null,
        '夏季高温工况下柜内温度超出设计上限，需要增加风扇数量并加大散热片',
        'BOM 由 A 版升级到 B 版：轴流风扇由 2 台增至 3 台，铝散热片由 60x60 加大到 80x80',
        '王磊',
        '2026-12-20',
        '2026-12-05 10:15:00',
        '2026-12-05 10:15:00',
      ])
      const id = Number(inserted.lastInsertRowid)
      insertItems(db, id, [{
        item_type: 'bom',
        item_id: Number(bom.id),
        item_code: text(bom.code),
        old_version: text(bom.version, 'A'),
        new_version: 'B',
        change_note: '风扇 2 台增至 3 台，散热片加大',
      }])
      added += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('engineering_change_seed', '1')")
    return { seeded: added > 0, changes: added }
  })
}
