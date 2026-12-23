/**
 * BOM 版本历史：BOM 头加明细快照、版本列表、任意两版本对比与旧账套回填。
 *
 * 快照在 BOM 新建 / 编辑保存 / 状态变更与工程变更应用后写入，保存的是当时的只读副本，
 * 后续修改不会回写历史；同一版本内容未变化时跳过重复写入，内容变化允许再记一条。
 * 快照属于审计副本，写入失败由调用方只记日志，不能阻断 BOM 业务保存。
 * 旧账套第一次读取版本列表时按 BOM 补一条当前快照，app_meta 标记保证只做一次。
 */
import {
  all, get, int, nowStamp, parseJson, round2, run, text, transaction,
} from './common.js'

export const BOM_VERSION_BACKFILL_KEY = 'bom_version_backfill'

const STATUS_LABELS = { active: '启用', inactive: '停用' }

/**
 * 给 BOM 列表 / 详情行补生产工单引用数，供页面隐藏「删除」并给出只读说明。
 *
 * 宿主 deleteBom 按 work_orders.bom_id 拒绝删除被引用 BOM，页面据此保持同一口径；
 * 只追加 work_order_ref_count / referenced 字段，不改变既有字段与删除校验。
 */
export function attachBomWorkOrderRefs(db, rows) {
  const list = Array.isArray(rows) ? rows : []
  const ids = list.map((row) => int(row && row.id)).filter((id) => id > 0)
  const counts = new Map()
  if (ids.length) {
    const placeholders = ids.map(() => '?').join(', ')
    const found = all(db, 'SELECT bom_id, COUNT(*) AS n FROM work_orders WHERE bom_id IN (' + placeholders + ') GROUP BY bom_id', ids)
    for (const item of found) counts.set(int(item.bom_id), int(item.n))
  }
  for (const row of list) {
    const count = counts.get(int(row && row.id)) || 0
    row.work_order_ref_count = count
    row.referenced = count > 0
  }
  return list
}

/** 头字段对比标签与格式：顺序即对比弹窗的字段顺序，格式由客户端按同名规则渲染。 */
const HEADER_FIELDS = [
  ['code', 'BOM 编码', 'text'],
  ['name', 'BOM 名称', 'text'],
  ['material_code', '产出成品编码', 'text'],
  ['material_name', '产出成品', 'text'],
  ['version', '版本', 'text'],
  ['qty', '产出数量', 'number'],
  ['status', '状态', 'status'],
  ['cost', 'BOM 总成本', 'money'],
  ['effective_from', '生效日期', 'text'],
  ['effective_to', '失效日期', 'text'],
  ['approved_by', '审批人', 'text'],
  ['approved_at', '审批时间', 'text'],
  ['remark', '备注', 'text'],
]

/** 明细差异只看数量、单位成本与损耗率，物料本身的替换按新增 / 删除处理。 */
const LINE_FIELDS = [
  ['operation_seq', '工序号', 'number'],
  ['qty', '标准用量', 'number'],
  ['unit_cost', '单位成本', 'money'],
  ['scrap_rate', '损耗率', 'percent'],
]

function actorNameOf(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.display_name, text(source.username, '系统'))
}

function statusLabelOf(value) {
  const key = text(value)
  return STATUS_LABELS[key] || key || '—'
}

/** 读取 BOM 当前头与明细，返回固定字段顺序的快照对象；BOM 不存在返回 null。 */
export function buildBomSnapshot(db, idInput) {
  const bomId = int(idInput)
  if (bomId < 1) return null
  const header = get(db, `SELECT b.*, m.code AS material_code, m.name AS material_name
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id WHERE b.id = ?`, [bomId])
  if (!header) return null
  // 用料行绑定的图纸随快照保存，回滚时按 document_id 恢复；历史快照没有该字段时按未绑定处理
  const lines = all(db, `SELECT l.material_id, l.operation_seq, l.qty, l.scrap_rate, l.unit_cost, l.document_id,
      m.code AS material_code, m.name AS material_name, m.spec, m.unit
    FROM bom_lines l LEFT JOIN materials m ON m.id = l.material_id
    WHERE l.bom_id = ? ORDER BY l.id`, [bomId])
  return {
    header: {
      id: int(header.id),
      code: text(header.code),
      name: text(header.name),
      material_id: int(header.material_id),
      material_code: text(header.material_code),
      material_name: text(header.material_name),
      version: text(header.version),
      qty: Number(header.qty) || 0,
      status: text(header.status, 'active'),
      cost: Number(header.cost) || 0,
      effective_from: text(header.effective_from),
      effective_to: text(header.effective_to),
      approved_by: text(header.approved_by),
      approved_at: text(header.approved_at),
      remark: text(header.remark),
      created_at: text(header.created_at),
    },
    lines: lines.map((line) => ({
      material_id: int(line.material_id),
      material_code: text(line.material_code),
      material_name: text(line.material_name),
      spec: text(line.spec),
      unit: text(line.unit),
      qty: Number(line.qty) || 0,
      scrap_rate: Number(line.scrap_rate) || 0,
      unit_cost: Number(line.unit_cost) || 0,
      document_id: line.document_id === null || line.document_id === undefined || int(line.document_id) < 1
        ? null : int(line.document_id),
    })),
  }
}

function insertVersionRow(db, snapshot, meta = {}) {
  const header = snapshot.header
  const inserted = run(db, `INSERT INTO bom_versions
    (bom_id, version, effective_from, effective_to, status, snapshot_json, change_reason, change_id, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    header.id, header.version, header.effective_from, header.effective_to, header.status,
    JSON.stringify(snapshot), text(meta.changeReason, 'BOM 保存'),
    meta.changeId === undefined || meta.changeId === null || meta.changeId === '' ? null : int(meta.changeId),
    text(meta.createdBy), text(meta.createdAt) || nowStamp(),
  ])
  return Number(inserted.lastInsertRowid)
}

/**
 * 写入一条 BOM 版本快照；同一 BOM 最新一条版本与快照内容完全一致时跳过（幂等）。
 * 返回 { recorded, deduped, id, version, line_count, error }，内部捕获异常，调用方只记日志。
 */
export function recordBomSnapshot(db, idInput, options = {}) {
  const meta = options && typeof options === 'object' ? options : {}
  try {
    const snapshot = buildBomSnapshot(db, idInput)
    if (!snapshot) return { recorded: false, deduped: false, id: 0, version: '', line_count: 0, error: 'BOM 不存在，未写入版本快照' }
    const header = snapshot.header
    const snapshotJson = JSON.stringify(snapshot)
    const latest = get(db, `SELECT id, version, snapshot_json FROM bom_versions
      WHERE bom_id = ? ORDER BY created_at DESC, id DESC LIMIT 1`, [header.id])
    if (latest && text(latest.version) === header.version && String(latest.snapshot_json) === snapshotJson) {
      return {
        recorded: false, deduped: true, id: int(latest.id), version: header.version,
        line_count: snapshot.lines.length,
      }
    }
    const id = insertVersionRow(db, snapshot, meta)
    return {
      recorded: true, deduped: false, id, version: header.version, line_count: snapshot.lines.length,
    }
  } catch (error) {
    return {
      recorded: false, deduped: false, id: 0, version: '', line_count: 0,
      error: String(error && error.message ? error.message : error),
    }
  }
}

/**
 * BOM 保存后的快照：编辑时根据状态是否变化区分「状态变更」与「编辑保存」，
 * 允许调用方通过 body.change_reason 覆盖原因（如手工补录的变更说明）。
 */
export function recordBomSaveSnapshot(db, idInput, input = {}) {
  const body = input && typeof input.body === 'object' && input.body ? input.body : {}
  const before = input && input.before && input.before.row ? input.before.row : (input ? input.before : null)
  let reason = text(body.change_reason, text(body.changeReason))
  if (!reason) {
    if (!before) {
      reason = '新建 BOM'
    } else {
      const current = text(before.status, 'active')
      const next = text(body.status, current)
      reason = current === next ? '编辑保存' : '状态变更：' + statusLabelOf(current) + '→' + statusLabelOf(next)
    }
  }
  return recordBomSnapshot(db, idInput, {
    changeReason: reason,
    changeId: body.change_id === undefined ? body.changeId : body.change_id,
    createdBy: actorNameOf(input && input.actor),
  })
}

/**
 * 旧账套回填：标记未写入时给还没有任何版本记录的 BOM 各补一条当前快照，
 * 已有记录的不再重复；写入 app_meta 标记后再次打开或读取版本列表都不会重复回填。
 */
export function ensureBomVersionsBackfill(db) {
  const marker = get(db, 'SELECT value FROM app_meta WHERE key = ?', [BOM_VERSION_BACKFILL_KEY])
  if (marker && marker.value === '1') return { applied: false, backfilled: 0 }
  return transaction(db, () => {
    const rows = all(db, `SELECT b.id, b.created_at FROM boms b
      WHERE NOT EXISTS (SELECT 1 FROM bom_versions v WHERE v.bom_id = b.id) ORDER BY b.id`)
    let backfilled = 0
    for (const row of rows) {
      const snapshot = buildBomSnapshot(db, row.id)
      if (!snapshot) continue
      insertVersionRow(db, snapshot, {
        changeReason: '历史回填',
        createdBy: '系统',
        createdAt: text(row.created_at) || nowStamp(),
      })
      backfilled += 1
    }
    run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [BOM_VERSION_BACKFILL_KEY, '1'])
    return { applied: true, backfilled }
  })
}

function versionView(row, currentId) {
  const snapshot = parseJson(row.snapshot_json, null)
  const lines = snapshot && Array.isArray(snapshot.lines) ? snapshot.lines : []
  return {
    id: int(row.id),
    bom_id: int(row.bom_id),
    version: text(row.version),
    effective_from: text(row.effective_from),
    effective_to: text(row.effective_to),
    status: text(row.status),
    line_count: lines.length,
    change_reason: text(row.change_reason),
    change_id: row.change_id === null || row.change_id === undefined ? null : int(row.change_id),
    created_by: text(row.created_by),
    created_at: text(row.created_at),
    is_current: int(row.id) === int(currentId),
  }
}

/** 版本列表（不含 snapshot_json）：按创建时间倒序，最新一条标记为当前版本。 */
export function listBomVersions(store, idInput) {
  const db = store.requireDb()
  const bomId = int(idInput)
  if (bomId < 1) throw new Error('BOM ID 不合法：' + text(idInput))
  const bom = get(db, 'SELECT id, code, name, version, status FROM boms WHERE id = ?', [bomId])
  if (!bom) throw new Error('BOM 不存在。')
  try {
    ensureBomVersionsBackfill(db)
  } catch {
    // 回填失败不影响返回已有版本记录，下次读取会因标记未写入而重试
  }
  const rows = all(db, `SELECT id, bom_id, version, effective_from, effective_to, status, snapshot_json,
      change_reason, change_id, created_by, created_at
    FROM bom_versions WHERE bom_id = ? ORDER BY created_at DESC, id DESC`, [bomId])
  const currentId = rows.length ? int(rows[0].id) : 0
  return {
    bom: {
      id: int(bom.id), code: text(bom.code), name: text(bom.name),
      version: text(bom.version), status: text(bom.status),
    },
    rows: rows.map((row) => versionView(row, currentId)),
    total: rows.length,
    current_id: currentId,
  }
}

function equalValue(fieldType, left, right) {
  if (fieldType === 'number' || fieldType === 'money' || fieldType === 'percent') {
    return Math.abs((Number(left) || 0) - (Number(right) || 0)) < 1e-9
  }
  return text(left) === text(right)
}

function headerChangesOf(fromHeader, toHeader) {
  const changes = []
  for (const [field, label, type] of HEADER_FIELDS) {
    if (equalValue(type, fromHeader[field], toHeader[field])) continue
    changes.push({ field, label, type, from: fromHeader[field], to: toHeader[field] })
  }
  return changes
}

function lineKeyOf(line) {
  return String(int(line.material_id))
}

function lineViewOf(line) {
  return {
    material_id: int(line.material_id),
    material_code: text(line.material_code),
    material_name: text(line.material_name),
    spec: text(line.spec),
    unit: text(line.unit),
    operation_seq: Number(line.operation_seq) || 0,
    qty: Number(line.qty) || 0,
    scrap_rate: Number(line.scrap_rate) || 0,
    unit_cost: Number(line.unit_cost) || 0,
  }
}

function linesDiffOf(fromLines, toLines) {
  const fromMap = new Map()
  for (const line of Array.isArray(fromLines) ? fromLines : []) fromMap.set(lineKeyOf(line), lineViewOf(line))
  const toMap = new Map()
  for (const line of Array.isArray(toLines) ? toLines : []) toMap.set(lineKeyOf(line), lineViewOf(line))
  const added = []
  const removed = []
  const changed = []
  let unchanged = 0
  for (const [key, line] of toMap) {
    const previous = fromMap.get(key)
    if (!previous) {
      added.push(line)
      continue
    }
    const changes = []
    for (const [field, label, type] of LINE_FIELDS) {
      if (equalValue(type, previous[field], line[field])) continue
      changes.push({ field, label, type, from: previous[field], to: line[field] })
    }
    if (changes.length) {
      changed.push({ ...line, from: previous, to: line, changes })
    } else {
      unchanged += 1
    }
  }
  for (const [key, line] of fromMap) {
    if (!toMap.has(key)) removed.push(line)
  }
  added.sort((left, right) => { const a = left.material_code; const b = right.material_code; return a < b ? -1 : a > b ? 1 : 0 })
  removed.sort((left, right) => { const a = left.material_code; const b = right.material_code; return a < b ? -1 : a > b ? 1 : 0 })
  changed.sort((left, right) => { const a = left.material_code; const b = right.material_code; return a < b ? -1 : a > b ? 1 : 0 })
  return { added, removed, changed, unchanged }
}

function versionRowOf(db, bomId, idInput, label) {
  const raw = text(idInput)
  if (!raw) throw new Error('缺少对比参数：' + label + '（from / to 为版本记录 ID）')
  const id = int(raw)
  if (id < 1) throw new Error('版本记录 ID 不合法：' + raw)
  const row = get(db, 'SELECT * FROM bom_versions WHERE id = ?', [id])
  if (!row) throw new Error('版本记录不存在：' + raw)
  if (int(row.bom_id) !== bomId) throw new Error('版本记录不属于该 BOM：' + raw)
  return row
}

/**
 * 两个版本对比：头字段差异、明细按 material_id 归并成新增 / 删除 / 变化，
 * 未变化的明细只返回计数；from 为基准版本，to 为对比版本，结果只读。
 */
export function compareBomVersions(store, idInput, fromInput, toInput) {
  const db = store.requireDb()
  const bomId = int(idInput)
  if (bomId < 1) throw new Error('BOM ID 不合法：' + text(idInput))
  const bom = get(db, 'SELECT id, code, name, version, status FROM boms WHERE id = ?', [bomId])
  if (!bom) throw new Error('BOM 不存在。')
  const fromRow = versionRowOf(db, bomId, fromInput, '基准版本')
  const toRow = versionRowOf(db, bomId, toInput, '对比版本')
  if (int(fromRow.id) === int(toRow.id)) throw new Error('不能对比同一个版本，请选择两条不同的版本记录。')
  const fromSnapshot = parseJson(fromRow.snapshot_json, { header: {}, lines: [] })
  const toSnapshot = parseJson(toRow.snapshot_json, { header: {}, lines: [] })
  const fromHeader = fromSnapshot && fromSnapshot.header ? fromSnapshot.header : {}
  const toHeader = toSnapshot && toSnapshot.header ? toSnapshot.header : {}
  const headerChanges = headerChangesOf(fromHeader, toHeader)
  const lines = linesDiffOf(
    fromSnapshot && Array.isArray(fromSnapshot.lines) ? fromSnapshot.lines : [],
    toSnapshot && Array.isArray(toSnapshot.lines) ? toSnapshot.lines : [],
  )
  return {
    bom: {
      id: int(bom.id), code: text(bom.code), name: text(bom.name),
      version: text(bom.version), status: text(bom.status),
    },
    from: versionView(fromRow, 0),
    to: versionView(toRow, 0),
    header: { from: fromHeader, to: toHeader },
    header_changes: headerChanges,
    lines,
    summary: {
      header_changed: headerChanges.length,
      added: lines.added.length,
      removed: lines.removed.length,
      changed: lines.changed.length,
      unchanged: lines.unchanged,
      from_lines: (fromSnapshot && Array.isArray(fromSnapshot.lines) ? fromSnapshot.lines.length : 0),
      to_lines: (toSnapshot && Array.isArray(toSnapshot.lines) ? toSnapshot.lines.length : 0),
    },
  }
}

/** 回滚后返回的 BOM 头：与生产服务详情查询保持一致，附单位材料成本供列表直接使用。 */
function restoredBomRowOf(db, bomId) {
  const row = get(db, `SELECT b.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, m.category AS material_category
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id WHERE b.id = ?`, [bomId])
  if (!row) return null
  row.unit_cost = Number(row.qty) > 0 ? round2(Number(row.cost) / Number(row.qty)) : 0
  return row
}

function restoredBomLinesOf(db, bomId) {
  return all(db, `SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit
    FROM bom_lines l JOIN materials m ON m.id = l.material_id
    WHERE l.bom_id = ? ORDER BY l.id`, [bomId])
}

/**
 * 校验历史快照能否整体恢复：缺头 / 缺明细 / 产出或用料物料已被删除 / 数量与损耗率非法时
 * 抛中文原因，BOM 头与明细保持原样；快照是写时副本，正常数据不会被拒绝。
 */
function validatedRollbackSnapshot(db, versionRow, rawVersionId) {
  const snapshot = parseJson(versionRow.snapshot_json, null)
  const header = snapshot && typeof snapshot === 'object' && snapshot.header && typeof snapshot.header === 'object'
    ? snapshot.header : null
  const lines = snapshot && typeof snapshot === 'object' && Array.isArray(snapshot.lines) ? snapshot.lines : null
  if (!header || !lines) throw new Error('版本快照内容不完整，无法回滚：' + rawVersionId)
  if (!lines.length) throw new Error('版本快照没有用料明细，无法回滚：' + rawVersionId)
  const materialId = int(header.material_id)
  if (materialId < 1 || !get(db, 'SELECT id FROM materials WHERE id = ?', [materialId])) {
    throw new Error('版本快照中的产出物料已不存在，无法回滚：' + rawVersionId)
  }
  const qty = Number(header.qty)
  if (!(qty > 0)) throw new Error('版本快照中的产出数量不合法，无法回滚：' + rawVersionId)
  const status = text(header.status, 'active')
  if (status !== 'active' && status !== 'inactive') {
    throw new Error('版本快照中的状态不合法，无法回滚：' + rawVersionId)
  }
  const seen = new Set()
  const restoredLines = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] && typeof lines[index] === 'object' ? lines[index] : {}
    const label = '版本快照第 ' + (index + 1) + ' 行'
    const lineMaterialId = int(line.material_id)
    if (lineMaterialId < 1 || !get(db, 'SELECT id FROM materials WHERE id = ?', [lineMaterialId])) {
      throw new Error(label + '用料物料已不存在，无法回滚：' + rawVersionId)
    }
    if (seen.has(lineMaterialId)) throw new Error(label + '用料重复（物料 ID ' + lineMaterialId + '），无法回滚：' + rawVersionId)
    seen.add(lineMaterialId)
    const lineQty = Number(line.qty)
    if (!(lineQty > 0)) throw new Error(label + '标准用量不合法，无法回滚：' + rawVersionId)
    const scrapRate = Number(line.scrap_rate) || 0
    if (scrapRate < 0 || scrapRate > 1) throw new Error(label + '损耗率不合法，无法回滚：' + rawVersionId)
    const operationSeq = Number.isInteger(Number(line.operation_seq)) && Number(line.operation_seq) >= 0 ? Number(line.operation_seq) : 0
    // 图纸绑定按 document_id 恢复；快照里的图纸已被删除时降级为未绑定，保证历史 BOM 仍可回滚
    const documentId = int(line.document_id)
    const documentBound = documentId > 0 && Boolean(get(db, 'SELECT id FROM plm_documents WHERE id = ?', [documentId]))
    restoredLines.push({
      material_id: lineMaterialId,
      operation_seq: operationSeq,
      qty: round2(lineQty),
      scrap_rate: round2(scrapRate),
      unit_cost: round2(line.unit_cost),
      document_id: documentBound ? documentId : null,
    })
  }
  return {
    header: {
      material_id: materialId,
      version: text(header.version) || text(versionRow.version) || 'A',
      qty: round2(qty),
      status,
      cost: round2(header.cost),
      effective_from: text(header.effective_from),
      effective_to: text(header.effective_to),
      approved_by: text(header.approved_by),
      approved_at: text(header.approved_at),
      remark: text(header.remark),
    },
    lines: restoredLines,
  }
}

/**
 * 回滚到指定历史版本：事务内用 snapshot_json 覆盖 BOM 头与 bom_lines，再追加一条回滚快照留痕。
 * 历史版本不删除，回滚前与回滚后的状态都在版本链里；回滚记录 change_reason=回滚到版本 vX，
 * change_id 可空（供工程变更等调用方关联单据）。非法 / 跨 BOM / 快照损坏时整体回滚并抛中文原因。
 */
export function rollbackBomVersion(store, bomIdInput, versionIdInput, options = {}) {
  const db = store.requireDb()
  const settings = options && typeof options === 'object' ? options : {}
  const bomId = int(bomIdInput)
  if (bomId < 1) throw new Error('BOM ID 不合法：' + text(bomIdInput))
  const rawVersionId = text(versionIdInput)
  const versionId = int(rawVersionId)
  if (versionId < 1) throw new Error('版本记录 ID 不合法：' + rawVersionId)
  const actor = settings.actor === undefined || settings.actor === null ? store.currentUser() : settings.actor
  const who = actorNameOf(actor)
  const result = transaction(db, () => {
    const bom = get(db, 'SELECT * FROM boms WHERE id = ?', [bomId])
    if (!bom) throw new Error('BOM 不存在。')
    const versionRow = get(db, 'SELECT * FROM bom_versions WHERE id = ?', [versionId])
    if (!versionRow) throw new Error('版本记录不存在：' + rawVersionId)
    if (int(versionRow.bom_id) !== bomId) throw new Error('版本记录不属于该 BOM，不能回滚：' + rawVersionId)
    const restored = validatedRollbackSnapshot(db, versionRow, rawVersionId)
    const header = restored.header
    run(db, `UPDATE boms SET material_id = ?, version = ?, qty = ?, status = ?, cost = ?,
        effective_from = ?, effective_to = ?, approved_by = ?, approved_at = ?, remark = ?
      WHERE id = ?`, [header.material_id, header.version, header.qty, header.status, header.cost,
      header.effective_from, header.effective_to, header.approved_by, header.approved_at, header.remark, bomId])
    run(db, 'DELETE FROM bom_lines WHERE bom_id = ?', [bomId])
    for (const line of restored.lines) {
      run(db, `INSERT INTO bom_lines (bom_id, material_id, operation_seq, qty, scrap_rate, unit_cost, document_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [bomId, line.material_id, line.operation_seq || 0, line.qty, line.scrap_rate, line.unit_cost, line.document_id || null])
    }
    const snapshot = buildBomSnapshot(db, bomId)
    if (!snapshot) throw new Error('回滚后读取 BOM 快照失败。')
    const reason = '回滚到版本 v' + (text(versionRow.version) || header.version)
    const rollbackId = insertVersionRow(db, snapshot, {
      changeReason: reason,
      changeId: settings.changeId === undefined ? settings.change_id : settings.changeId,
      createdBy: who,
    })
    const rollbackRow = get(db, 'SELECT * FROM bom_versions WHERE id = ?', [rollbackId])
    return {
      row: restoredBomRowOf(db, bomId),
      lines: restoredBomLinesOf(db, bomId),
      rollback_id: rollbackId,
      rollback: {
        id: rollbackId,
        version: text(rollbackRow ? rollbackRow.version : header.version),
        change_reason: text(rollbackRow ? rollbackRow.change_reason : reason),
        created_by: text(rollbackRow ? rollbackRow.created_by : who),
        created_at: text(rollbackRow ? rollbackRow.created_at : ''),
        line_count: snapshot.lines.length,
      },
      source_version: {
        id: versionId,
        version: text(versionRow.version),
        effective_from: text(versionRow.effective_from),
        effective_to: text(versionRow.effective_to),
        created_at: text(versionRow.created_at),
        change_reason: text(versionRow.change_reason),
      },
    }
  })
  store.audit('production.bom.rollback', 'bom', String(bomId), JSON.stringify({
    code: text(result.row ? result.row.code : ''),
    source_version_id: versionId,
    source_version: text(result.source_version.version),
    rollback_id: result.rollback_id,
    line_count: result.rollback.line_count,
  }))
  return result
}
