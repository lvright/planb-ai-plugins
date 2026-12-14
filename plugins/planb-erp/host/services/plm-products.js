/**
 * PLM 产品视图：以物料（产品）为中心聚合 BOM 版本、多级结构、图文档与工程变更。
 *
 * 产品全集只取与 BOM / 图文档 / 工程变更存在任一关系的物料：BOM 的产出成品、图文档
 * 挂接物料、工程变更主物料，以及变更明细反查到的 BOM / 图文档 / 物料所属产品。
 * 生效判断复用生产服务的 bomEffectiveInfo 与 effectiveBomOf，多级结构复用 plm.js 的
 * bomTree，BOM 版本直接读 bom_versions，图文档文件版本数量读 plm_document_versions。
 * 全部是只读查询，风险提示按规则派生，不写业务表、不回填版本快照。
 */
import { all, get, int, parseJson, round2, text, today } from './common.js'
import { bomEffectiveInfo, effectiveBomOf, normalizeDate } from './production.js'
import { bomTree, PLM_DOC_META } from './plm.js'
import { ENGINEERING_META } from './engineering-changes.js'

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const DEFAULT_TREE_DEPTH = 10
const MAX_TREE_DEPTH = 20
const IN_PROGRESS_CHANGE_STATUSES = ['draft', 'reviewing']
const APPROVED_CHANGE_STATUSES = ['approved']
const BOM_STATUS_LABELS = { active: '启用', inactive: '停用' }

const DOC_TYPE_LABELS = Object.fromEntries(PLM_DOC_META.docTypes.map((item) => [item.id, item.label]))
const DOC_STATUS_LABELS = Object.fromEntries(PLM_DOC_META.statuses.map((item) => [item.id, item.label]))
const CHANGE_TYPE_LABELS = Object.fromEntries(ENGINEERING_META.types.map((item) => [item.id, item.label]))
const CHANGE_STATUS_LABELS = Object.fromEntries(ENGINEERING_META.statuses.map((item) => [item.id, item.label]))
const CHANGE_ITEM_LABELS = Object.fromEntries(ENGINEERING_META.itemTypes.map((item) => [item.id, item.label]))

/** 产品关系判定：BOM 产出、图文档挂接、变更主物料与变更明细反查四类关系任一命中。 */
const PRODUCT_RELATION_SQL = `(
  EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id)
  OR EXISTS (SELECT 1 FROM plm_documents d WHERE d.material_id = m.id)
  OR EXISTS (SELECT 1 FROM engineering_changes c WHERE c.material_id = m.id)
  OR EXISTS (
    SELECT 1 FROM engineering_change_items i
    WHERE (i.item_type = 'material' AND i.item_id = m.id)
       OR (i.item_type = 'bom' AND i.item_id IN (SELECT b2.id FROM boms b2 WHERE b2.material_id = m.id))
       OR (i.item_type = 'document' AND i.item_id IN (SELECT d2.id FROM plm_documents d2 WHERE d2.material_id = m.id))
  )
)`

function placeholdersOf(count) {
  return Array.from({ length: count }, () => '?').join(', ')
}

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

function uniqueList(values) {
  return Array.from(new Set(values))
}

/**
 * 启用 BOM 候选排序：与生产服务 effectiveBomOf 同一口径，生效日期最新优先、
 * 未设置生效日期的排在后面，同日多版本按 id 倒序，保证列表与详情选版一致。
 */
function sortBomCandidates(rows) {
  return rows.slice().sort((left, right) => {
    const leftFrom = text(left.effective_from)
    const rightFrom = text(right.effective_from)
    if (!leftFrom && rightFrom) return 1
    if (leftFrom && !rightFrom) return -1
    if (leftFrom !== rightFrom) return leftFrom < rightFrom ? 1 : -1
    return int(right.id) - int(left.id)
  })
}

function pickEffectiveBom(rows, asOf) {
  const candidates = sortBomCandidates(rows.filter((row) => text(row.status) === 'active'))
  for (const row of candidates) {
    const info = bomEffectiveInfo(row, asOf)
    if (info.is_effective) return { bom: Object.assign({}, row, info), candidates }
  }
  return { bom: null, candidates }
}

function addChange(map, materialId, row) {
  const id = int(materialId)
  if (id < 1) return
  if (!map.has(id)) map.set(id, new Map())
  map.get(id).set(int(row.id), row)
}

function groupByMaterial(rows) {
  const map = new Map()
  for (const row of rows) {
    const id = int(row.material_id)
    if (!map.has(id)) map.set(id, [])
    map.get(id).push(row)
  }
  return map
}

function bomsOfMaterials(db, materialIds) {
  const ids = uniqueList(materialIds.map((value) => int(value)).filter((value) => value > 0))
  if (!ids.length) return new Map()
  const rows = all(db, `SELECT id, material_id, code, name, version, qty, cost, status,
      effective_from, effective_to, approved_by, approved_at, created_at
    FROM boms WHERE material_id IN (${placeholdersOf(ids.length)}) ORDER BY id DESC`, ids)
  return groupByMaterial(rows)
}

function bomVersionsOfMaterials(db, materialIds) {
  const ids = uniqueList(materialIds.map((value) => int(value)).filter((value) => value > 0))
  if (!ids.length) return new Map()
  const rows = all(db, `SELECT v.id, v.bom_id, v.version, v.status, v.effective_from, v.effective_to,
      v.change_reason, v.change_id, v.created_by, v.created_at,
      b.material_id, b.code AS bom_code
    FROM bom_versions v JOIN boms b ON b.id = v.bom_id
    WHERE b.material_id IN (${placeholdersOf(ids.length)})
    ORDER BY v.created_at DESC, v.id DESC`, ids)
  return groupByMaterial(rows)
}

function documentsOfMaterials(db, materialIds) {
  const ids = uniqueList(materialIds.map((value) => int(value)).filter((value) => value > 0))
  if (!ids.length) return new Map()
  const rows = all(db, `SELECT id, material_id, code, name, doc_type, version, status, updated_at, created_at,
      CASE WHEN file_data <> '' THEN 1 ELSE 0 END AS has_file
    FROM plm_documents WHERE material_id IN (${placeholdersOf(ids.length)})
    ORDER BY updated_at DESC, id DESC`, ids)
  return groupByMaterial(rows)
}

/**
 * 产品维度的工程变更：先取变更主物料直接命中的单，再用变更明细反查
 * BOM 产出成品 / 图文档挂接物料 / 物料对象，同一产品同一张变更只计一次。
 */
function changesOfMaterials(db, materialIds) {
  const ids = uniqueList(materialIds.map((value) => int(value)).filter((value) => value > 0))
  const result = new Map()
  if (!ids.length) return result
  const placeholders = placeholdersOf(ids.length)
  for (const row of all(db, `SELECT * FROM engineering_changes WHERE material_id IN (${placeholders})`, ids)) {
    addChange(result, row.material_id, row)
  }
  const linked = all(db, `SELECT c.*, i.item_type AS link_type, i.item_id AS link_id,
      b.material_id AS bom_material_id, d.material_id AS doc_material_id
    FROM engineering_change_items i
    JOIN engineering_changes c ON c.id = i.change_id
    LEFT JOIN boms b ON i.item_type = 'bom' AND b.id = i.item_id
    LEFT JOIN plm_documents d ON i.item_type = 'document' AND d.id = i.item_id
    WHERE (i.item_type = 'material' AND i.item_id IN (${placeholders}))
       OR (i.item_type = 'bom' AND b.material_id IN (${placeholders}))
       OR (i.item_type = 'document' AND d.material_id IN (${placeholders}))`,
    [...ids, ...ids, ...ids])
  const wanted = new Set(ids)
  for (const row of linked) {
    const targets = []
    if (text(row.link_type) === 'material' && wanted.has(int(row.link_id))) targets.push(int(row.link_id))
    if (text(row.link_type) === 'bom' && wanted.has(int(row.bom_material_id))) targets.push(int(row.bom_material_id))
    if (text(row.link_type) === 'document' && wanted.has(int(row.doc_material_id))) targets.push(int(row.doc_material_id))
    for (const target of targets) addChange(result, target, row)
  }
  return result
}

function risksOf(input) {
  const risks = []
  if (!input.activeBomCount) {
    risks.push({
      code: 'missing_bom',
      label: '缺 BOM',
      tone: 'danger',
      detail: input.bomCount
        ? '该产品的 BOM 全部停用，无法展开结构、参与 MRP 或下达工单。'
        : '该产品尚未维护 BOM，无法展开产品结构、参与 MRP 或下达工单。',
    })
  }
  if (!input.releasedDocCount) {
    risks.push({
      code: 'missing_doc',
      label: '缺图文档',
      tone: 'amber',
      detail: input.docCount
        ? '已登记 ' + input.docCount + ' 份图文档但均未发布，生产现场没有可用的受控版本。'
        : '该产品尚未登记图文档，缺少受控图纸、规范或 3D 模型。',
    })
  }
  if (input.activeBomCount && !input.effectiveBom) {
    risks.push({
      code: 'bom_not_effective',
      label: 'BOM 未生效',
      tone: 'sky',
      detail: '启用 BOM 在基准日 ' + input.asOf + ' 均未生效，当前结构只按所选版本展示，不参与选版。',
    })
  }
  if (input.changeApproved) {
    risks.push({
      code: 'change_pending_apply',
      label: '变更待应用',
      tone: 'amber',
      detail: '有 ' + input.changeApproved + ' 张已批准的工程变更尚未应用，BOM 与图文档版本仍为变更前状态。',
    })
  }
  return risks
}

function buildProductRow(material, context) {
  const bomRows = Array.isArray(context.bomRows) ? context.bomRows : []
  const versionRows = Array.isArray(context.versionRows) ? context.versionRows : []
  const docRows = Array.isArray(context.docRows) ? context.docRows : []
  const changeRows = Array.isArray(context.changeRows) ? context.changeRows : []
  const selection = pickEffectiveBom(bomRows, context.asOf)
  const activeBoms = selection.candidates
  const latestVersion = versionRows.length ? versionRows[0] : null
  const chosenBom = selection.bom || activeBoms[0] || (bomRows.length ? bomRows[0] : null)
  const releasedDocs = docRows.filter((row) => text(row.status) === 'released')
  const drawingDocs = releasedDocs.filter((row) => text(row.doc_type) === 'drawing')
  const latestDoc = docRows.length ? docRows[0] : null
  const changeInProgress = changeRows.filter((row) => IN_PROGRESS_CHANGE_STATUSES.includes(text(row.status))).length
  const changeApproved = changeRows.filter((row) => APPROVED_CHANGE_STATUSES.includes(text(row.status))).length
  let effectiveStatus = 'none'
  let effectiveLabel = '无启用 BOM'
  if (selection.bom) {
    effectiveStatus = text(selection.bom.effective_status, 'unset')
    effectiveLabel = text(selection.bom.effective_label, '未设置')
  } else if (activeBoms.length) {
    const info = bomEffectiveInfo(activeBoms[0], context.asOf)
    effectiveStatus = info.effective_status
    effectiveLabel = info.effective_label
  }
  const risks = risksOf({
    asOf: context.asOf,
    bomCount: bomRows.length,
    activeBomCount: activeBoms.length,
    effectiveBom: selection.bom,
    docCount: docRows.length,
    releasedDocCount: releasedDocs.length,
    changeApproved,
  })
  const riskCodes = risks.map((item) => item.code)
  return {
    material_id: int(material.id),
    code: text(material.code),
    name: text(material.name),
    spec: text(material.spec),
    unit: text(material.unit),
    category: text(material.category),
    material_status: text(material.status, 'active'),
    bom_count: bomRows.length,
    active_bom_count: activeBoms.length,
    latest_bom_id: chosenBom ? int(chosenBom.id) : null,
    latest_bom_code: chosenBom ? text(chosenBom.code) : '',
    latest_bom_version: latestVersion ? text(latestVersion.version) : (chosenBom ? text(chosenBom.version) : ''),
    latest_bom_version_at: latestVersion ? text(latestVersion.created_at) : '',
    bom_effective_status: effectiveStatus,
    bom_effective_label: effectiveLabel,
    doc_count: docRows.length,
    released_doc_count: releasedDocs.length,
    drawing_doc_count: drawingDocs.length,
    latest_doc_id: latestDoc ? int(latestDoc.id) : null,
    latest_doc_code: latestDoc ? text(latestDoc.code) : '',
    latest_doc_version: latestDoc ? text(latestDoc.version) : '',
    latest_doc_at: latestDoc ? text(latestDoc.updated_at) : '',
    change_total: changeRows.length,
    change_in_progress: changeInProgress,
    change_approved: changeApproved,
    last_change_at: text(material.last_change_at),
    risk_missing_bom: riskCodes.includes('missing_bom'),
    risk_missing_doc: riskCodes.includes('missing_doc'),
    has_risk: risks.length > 0,
    risk_codes: riskCodes,
    risks,
  }
}

const LAST_CHANGE_SQL = `(SELECT MAX(t) FROM (
  SELECT MAX(COALESCE(b.created_at, '')) AS t FROM boms b WHERE b.material_id = m.id
  UNION ALL SELECT MAX(COALESCE(v.created_at, '')) FROM bom_versions v JOIN boms bv ON bv.id = v.bom_id WHERE bv.material_id = m.id
  UNION ALL SELECT MAX(COALESCE(d.updated_at, '')) FROM plm_documents d WHERE d.material_id = m.id
  UNION ALL SELECT MAX(COALESCE(c.updated_at, '')) FROM engineering_changes c WHERE c.material_id = m.id
  UNION ALL SELECT MAX(COALESCE(c.updated_at, '')) FROM engineering_changes c WHERE c.id IN (
    SELECT i.change_id FROM engineering_change_items i
    WHERE (i.item_type = 'material' AND i.item_id = m.id)
       OR (i.item_type = 'bom' AND i.item_id IN (SELECT b3.id FROM boms b3 WHERE b3.material_id = m.id))
       OR (i.item_type = 'document' AND i.item_id IN (SELECT d3.id FROM plm_documents d3 WHERE d3.material_id = m.id))
  )
))`

function lastChangeAtOf(db, materialId) {
  const id = int(materialId)
  const row = get(db, `SELECT MAX(t) AS last_change_at FROM (
      SELECT MAX(COALESCE(created_at, '')) AS t FROM boms WHERE material_id = ?
      UNION ALL SELECT MAX(COALESCE(v.created_at, '')) FROM bom_versions v JOIN boms b ON b.id = v.bom_id WHERE b.material_id = ?
      UNION ALL SELECT MAX(COALESCE(updated_at, '')) FROM plm_documents WHERE material_id = ?
      UNION ALL SELECT MAX(COALESCE(updated_at, '')) FROM engineering_changes WHERE material_id = ?
      UNION ALL SELECT MAX(COALESCE(updated_at, '')) FROM engineering_changes WHERE id IN (
        SELECT i.change_id FROM engineering_change_items i
        WHERE (i.item_type = 'material' AND i.item_id = ?)
           OR (i.item_type = 'bom' AND i.item_id IN (SELECT b2.id FROM boms b2 WHERE b2.material_id = ?))
           OR (i.item_type = 'document' AND i.item_id IN (SELECT d2.id FROM plm_documents d2 WHERE d2.material_id = ?))
      )
    )`, [id, id, id, id, id, id, id])
  return text(row && row.last_change_at)
}

/**
 * 产品列表：分页返回有 BOM / 图文档 / 工程变更关系的产品。
 *
 * 最近变更时间取 BOM 创建、BOM 版本快照、图文档更新与变更更新的最大值，
 * 列表按最近变更时间倒序、物料编码升序，保证没有变更时间的产品顺序稳定。
 */
export function listPlmProducts(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const asOf = normalizeDate(input.asOf, '基准日期') || today()
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, int(input.pageSize, DEFAULT_PAGE_SIZE)))
  const keyword = text(input.q)
  const clauses = [PRODUCT_RELATION_SQL]
  const whereParams = []
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(m.code LIKE ? OR m.name LIKE ? OR m.spec LIKE ?)')
    whereParams.push(like, like, like)
  }
  const where = ' WHERE ' + clauses.join(' AND ')
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM materials m' + where, whereParams)
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id AND b.status = 'active') THEN 1 ELSE 0 END), 0) AS with_bom,
      COALESCE(SUM(CASE WHEN EXISTS (SELECT 1 FROM plm_documents d WHERE d.material_id = m.id) THEN 1 ELSE 0 END), 0) AS with_doc,
      COALESCE(SUM(CASE WHEN EXISTS (
        SELECT 1 FROM engineering_changes c
        WHERE c.material_id = m.id
           OR c.id IN (SELECT i.change_id FROM engineering_change_items i
              WHERE (i.item_type = 'material' AND i.item_id = m.id)
                 OR (i.item_type = 'bom' AND i.item_id IN (SELECT b.id FROM boms b WHERE b.material_id = m.id))
                 OR (i.item_type = 'document' AND i.item_id IN (SELECT d.id FROM plm_documents d WHERE d.material_id = m.id)))
      ) THEN 1 ELSE 0 END), 0) AS with_change,
      COALESCE(SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id AND b.status = 'active') THEN 1 ELSE 0 END), 0) AS missing_bom,
      COALESCE(SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM plm_documents d WHERE d.material_id = m.id AND d.status = 'released') THEN 1 ELSE 0 END), 0) AS missing_doc,
      COALESCE(SUM(CASE WHEN
        (NOT EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id AND b.status = 'active'))
        OR (NOT EXISTS (SELECT 1 FROM plm_documents d WHERE d.material_id = m.id AND d.status = 'released'))
        THEN 1 ELSE 0 END), 0) AS risky,
      COALESCE(SUM(CASE WHEN EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id AND b.status = 'active')
        AND NOT EXISTS (SELECT 1 FROM boms b WHERE b.material_id = m.id AND b.status = 'active'
          AND (b.effective_from = '' OR b.effective_from <= ?)
          AND (b.effective_to = '' OR b.effective_to >= ?))
        THEN 1 ELSE 0 END), 0) AS bom_not_effective
    FROM materials m` + where, [asOf, asOf, ...whereParams])
  const rows = all(db, `SELECT m.id, m.code, m.name, m.spec, m.unit, m.category, m.status,
      ${LAST_CHANGE_SQL} AS last_change_at
    FROM materials m` + where + ' ORDER BY last_change_at DESC, m.code ASC LIMIT ? OFFSET ?',
  [...whereParams, pageSize, (page - 1) * pageSize])
  const ids = rows.map((row) => int(row.id))
  const bomsByMaterial = bomsOfMaterials(db, ids)
  const versionsByMaterial = bomVersionsOfMaterials(db, ids)
  const docsByMaterial = documentsOfMaterials(db, ids)
  const changesByMaterial = changesOfMaterials(db, ids)
  return {
    rows: rows.map((material) => buildProductRow(material, {
      asOf,
      bomRows: bomsByMaterial.get(int(material.id)) || [],
      versionRows: versionsByMaterial.get(int(material.id)) || [],
      docRows: docsByMaterial.get(int(material.id)) || [],
      changeRows: Array.from((changesByMaterial.get(int(material.id)) || new Map()).values()),
    })),
    total: int(totalRow && totalRow.n),
    page,
    pageSize,
    as_of: asOf,
    summary: {
      total: int(summaryRow && summaryRow.total),
      with_bom: int(summaryRow && summaryRow.with_bom),
      with_doc: int(summaryRow && summaryRow.with_doc),
      with_change: int(summaryRow && summaryRow.with_change),
      missing_bom: int(summaryRow && summaryRow.missing_bom),
      missing_doc: int(summaryRow && summaryRow.missing_doc),
      bom_not_effective: int(summaryRow && summaryRow.bom_not_effective),
      risky: int(summaryRow && summaryRow.risky),
    },
  }
}

function structureOfProduct(db, materialId, asOf, depth) {
  let root = effectiveBomOf(db, materialId, asOf)
  let selection = 'effective'
  if (!root) {
    const actives = sortBomCandidates(all(db, "SELECT * FROM boms WHERE material_id = ? AND status = 'active'", [materialId]))
    if (actives.length) {
      root = actives[0]
      selection = 'active_latest'
    }
  }
  if (!root) {
    const latest = get(db, 'SELECT * FROM boms WHERE material_id = ? ORDER BY id DESC LIMIT 1', [materialId])
    if (latest) {
      root = latest
      selection = 'inactive_latest'
    }
  }
  if (!root) return null
  const tree = bomTree(db, root.id, { depth, asOf })
  const selectionLabel = selection === 'effective'
    ? '基准日生效版本'
    : (selection === 'active_latest' ? '最新启用版本' : '最新版本（停用）')
  return {
    bom_id: int(root.id),
    bom_code: text(root.code),
    bom_version: text(root.version),
    selection,
    selection_label: selectionLabel,
    as_of: asOf,
    depth: tree.depth,
    warnings: tree.warnings,
    cycles: tree.cycles,
    tree,
  }
}

function bomsDetailOfProduct(db, materialId, asOf, structure) {
  const rows = all(db, `SELECT b.*, m.code AS material_code, m.name AS material_name,
      (SELECT COUNT(*) FROM bom_lines l WHERE l.bom_id = b.id) AS line_count
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id
    WHERE b.material_id = ? ORDER BY b.id DESC`, [materialId])
  const versionStats = new Map()
  for (const row of all(db, `SELECT v.bom_id, COUNT(*) AS n, MAX(v.created_at) AS latest_at, MAX(v.id) AS latest_id
      FROM bom_versions v JOIN boms b ON b.id = v.bom_id
      WHERE b.material_id = ? GROUP BY v.bom_id`, [materialId])) {
    versionStats.set(int(row.bom_id), row)
  }
  return rows.map((row) => {
    const info = bomEffectiveInfo(row, asOf)
    const stats = versionStats.get(int(row.id)) || null
    const qtyValue = Number(row.qty) || 0
    const costValue = Number(row.cost) || 0
    return {
      id: int(row.id),
      code: text(row.code),
      name: text(row.name),
      material_id: row.material_id === null || row.material_id === undefined ? null : int(row.material_id),
      material_code: text(row.material_code),
      material_name: text(row.material_name),
      version: text(row.version),
      status: text(row.status),
      status_label: labelOf(BOM_STATUS_LABELS, row.status),
      qty: qtyValue,
      cost: round2(costValue),
      unit_cost: qtyValue > 0 ? round2(costValue / qtyValue) : 0,
      line_count: int(row.line_count),
      version_count: stats ? int(stats.n) : 0,
      latest_version_at: stats ? text(stats.latest_at) : '',
      latest_version_id: stats ? int(stats.latest_id) : null,
      effective_from: info.effective_from,
      effective_to: info.effective_to,
      effective_status: info.effective_status,
      effective_label: info.effective_label,
      is_effective: info.is_effective,
      approved_by: text(row.approved_by),
      approved_at: text(row.approved_at),
      created_at: text(row.created_at),
      is_structure_root: Boolean(structure && int(structure.bom_id) === int(row.id)),
    }
  })
}

function bomVersionsDetailOfProduct(db, materialId) {
  const rows = all(db, `SELECT v.*, b.code AS bom_code, b.name AS bom_name
    FROM bom_versions v JOIN boms b ON b.id = v.bom_id
    WHERE b.material_id = ? ORDER BY v.created_at DESC, v.id DESC`, [materialId])
  const changeIds = uniqueList(rows.map((row) => int(row.change_id)).filter((value) => value > 0))
  const changeNumbers = new Map()
  if (changeIds.length) {
    for (const row of all(db, `SELECT id, number FROM engineering_changes WHERE id IN (${placeholdersOf(changeIds.length)})`, changeIds)) {
      changeNumbers.set(int(row.id), text(row.number))
    }
  }
  const currentByBom = new Map()
  for (const row of rows) {
    const bomId = int(row.bom_id)
    if (!currentByBom.has(bomId)) currentByBom.set(bomId, int(row.id))
  }
  return rows.map((row) => {
    const snapshot = parseJson(row.snapshot_json, null)
    const lines = snapshot && Array.isArray(snapshot.lines) ? snapshot.lines : []
    const bomId = int(row.bom_id)
    return {
      id: int(row.id),
      bom_id: bomId,
      bom_code: text(row.bom_code),
      bom_name: text(row.bom_name),
      version: text(row.version),
      status: text(row.status),
      status_label: labelOf(BOM_STATUS_LABELS, row.status),
      effective_from: text(row.effective_from),
      effective_to: text(row.effective_to),
      line_count: lines.length,
      change_reason: text(row.change_reason),
      change_id: row.change_id === null || row.change_id === undefined ? null : int(row.change_id),
      change_number: changeNumbers.get(int(row.change_id)) || '',
      created_by: text(row.created_by),
      created_at: text(row.created_at),
      is_current: currentByBom.get(bomId) === int(row.id),
    }
  })
}

function fileVersionStatsOfDocuments(db, documentIds) {
  const ids = uniqueList(Array.isArray(documentIds) ? documentIds.map((value) => int(value)).filter((value) => value > 0) : [])
  const stats = new Map()
  if (!ids.length) return stats
  const rows = all(db, `SELECT document_id, COUNT(*) AS n, MAX(id) AS latest_id, MAX(created_at) AS latest_at
    FROM plm_document_versions WHERE document_id IN (${placeholdersOf(ids.length)})
    GROUP BY document_id`, ids)
  for (const row of rows) {
    stats.set(int(row.document_id), {
      count: int(row.n),
      latest_id: int(row.latest_id),
      latest_at: text(row.latest_at),
    })
  }
  return stats
}

/**
 * 图文档文件版本摘要：按文档分组返回最近 20 条快照元数据，file_version 按写入顺序
 * 从 1 递增（与 services/plm.js 的 listDocumentVersions 同一口径），不含附件正文。
 */
function fileVersionsOfDocuments(db, documentIds) {
  const ids = uniqueList(Array.isArray(documentIds) ? documentIds.map((value) => int(value)).filter((value) => value > 0) : [])
  const map = new Map()
  if (!ids.length) return map
  const rows = all(db, `SELECT id, document_id, version, file_name, file_type, file_size,
      change_note, created_by, created_at
    FROM plm_document_versions WHERE document_id IN (${placeholdersOf(ids.length)})
    ORDER BY document_id, created_at DESC, id DESC`, ids)
  const grouped = new Map()
  for (const row of rows) {
    const documentId = int(row.document_id)
    if (!grouped.has(documentId)) grouped.set(documentId, [])
    grouped.get(documentId).push(row)
  }
  for (const [documentId, list] of grouped) {
    const total = list.length
    map.set(documentId, list.slice(0, 20).map((row, index) => ({
      id: int(row.id),
      document_id: documentId,
      file_version: total - index,
      version: text(row.version, 'A'),
      file_name: text(row.file_name),
      file_type: text(row.file_type),
      file_size: int(row.file_size),
      change_note: text(row.change_note),
      created_by: text(row.created_by),
      created_at: text(row.created_at),
    })))
  }
  return map
}

function documentsDetailOfProduct(db, materialId) {
  const rows = all(db, `SELECT d.id, d.code, d.name, d.doc_type, d.version, d.status,
      d.file_name, d.file_path, d.file_type, d.file_size, d.owner, d.effective_date, d.remark,
      d.created_at, d.updated_at, d.bom_id,
      CASE WHEN d.file_data <> '' THEN 1 ELSE 0 END AS has_file,
      b.code AS bom_code, b.name AS bom_name, b.version AS bom_version
    FROM plm_documents d LEFT JOIN boms b ON b.id = d.bom_id
    WHERE d.material_id = ? ORDER BY d.updated_at DESC, d.id DESC`, [materialId])
  const versionStats = fileVersionStatsOfDocuments(db, rows.map((row) => int(row.id)))
  const fileVersions = fileVersionsOfDocuments(db, rows.map((row) => int(row.id)))
  return rows.map((row) => {
    const stats = versionStats.get(int(row.id)) || { count: 0, latest_id: 0, latest_at: '' }
    return {
      id: int(row.id),
      code: text(row.code),
      name: text(row.name),
      doc_type: text(row.doc_type),
      doc_type_label: labelOf(DOC_TYPE_LABELS, row.doc_type),
      version: text(row.version),
      status: text(row.status),
      status_label: labelOf(DOC_STATUS_LABELS, row.status),
      bom_id: row.bom_id === null || row.bom_id === undefined ? null : int(row.bom_id),
      bom_code: text(row.bom_code),
      bom_name: text(row.bom_name),
      bom_version: text(row.bom_version),
      file_name: text(row.file_name),
      file_path: text(row.file_path),
      file_type: text(row.file_type),
      file_size: int(row.file_size),
      has_file: int(row.has_file) === 1,
      owner: text(row.owner),
      effective_date: text(row.effective_date),
      remark: text(row.remark),
      file_version_count: stats.count,
      latest_file_version: stats.count,
      latest_file_version_id: stats.latest_id,
      latest_file_version_at: stats.latest_at,
      file_versions: fileVersions.get(int(row.id)) || [],
      created_at: text(row.created_at),
      updated_at: text(row.updated_at),
    }
  })
}

/**
 * 变更明细视图：同时给出对象当前名称、当前版本与是否存在，已删除对象仍保留编码，
 * 与工程变更页面的明细口径一致，便于产品视角直接判断影响范围。
 */
function changeItemsOfChanges(db, changeIds) {
  const ids = uniqueList(Array.isArray(changeIds) ? changeIds.map((value) => int(value)).filter((value) => value > 0) : [])
  const map = new Map()
  if (!ids.length) return map
  const rows = all(db, `SELECT i.*,
      b.name AS bom_name, b.version AS bom_current_version, b.status AS bom_status,
      d.name AS doc_name, d.version AS doc_current_version, d.status AS doc_status,
      m.name AS material_name, m.spec AS material_spec, m.status AS material_status
    FROM engineering_change_items i
    LEFT JOIN boms b ON i.item_type = 'bom' AND b.id = i.item_id
    LEFT JOIN plm_documents d ON i.item_type = 'document' AND d.id = i.item_id
    LEFT JOIN materials m ON i.item_type = 'material' AND m.id = i.item_id
    WHERE i.change_id IN (${placeholdersOf(ids.length)})
    ORDER BY i.id`, ids)
  for (const row of rows) {
    const item = {
      id: int(row.id),
      item_type: text(row.item_type),
      item_type_label: labelOf(CHANGE_ITEM_LABELS, row.item_type),
      item_id: int(row.item_id),
      item_code: text(row.item_code),
      item_name: '',
      item_spec: '',
      current_version: '',
      item_status: '',
      exists: false,
      old_version: text(row.old_version),
      new_version: text(row.new_version),
      change_note: text(row.change_note),
      applied_at: text(row.applied_at),
    }
    if (text(row.item_type) === 'bom' && text(row.bom_name)) {
      Object.assign(item, {
        exists: true, item_name: text(row.bom_name),
        current_version: text(row.bom_current_version), item_status: text(row.bom_status),
      })
    } else if (text(row.item_type) === 'document' && text(row.doc_name)) {
      Object.assign(item, {
        exists: true, item_name: text(row.doc_name),
        current_version: text(row.doc_current_version), item_status: text(row.doc_status),
      })
    } else if (text(row.item_type) === 'material' && text(row.material_name)) {
      Object.assign(item, {
        exists: true, item_name: text(row.material_name), item_spec: text(row.material_spec),
        item_status: text(row.material_status),
      })
    }
    const changeId = int(row.change_id)
    if (!map.has(changeId)) map.set(changeId, [])
    map.get(changeId).push(item)
  }
  return map
}

function changesDetailOfProduct(db, materialId) {
  const rows = all(db, `SELECT DISTINCT c.*, m.code AS material_code, m.name AS material_name
    FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id
    WHERE c.material_id = ?
       OR c.id IN (SELECT i.change_id FROM engineering_change_items i
          WHERE (i.item_type = 'material' AND i.item_id = ?)
             OR (i.item_type = 'bom' AND i.item_id IN (SELECT b.id FROM boms b WHERE b.material_id = ?))
             OR (i.item_type = 'document' AND i.item_id IN (SELECT d.id FROM plm_documents d WHERE d.material_id = ?)))
    ORDER BY c.updated_at DESC, c.id DESC`, [materialId, materialId, materialId, materialId])
  const itemsByChange = changeItemsOfChanges(db, rows.map((row) => int(row.id)))
  return rows.map((row) => {
    const items = itemsByChange.get(int(row.id)) || []
    return {
      id: int(row.id),
      number: text(row.number),
      title: text(row.title),
      type: text(row.type),
      type_label: labelOf(CHANGE_TYPE_LABELS, row.type),
      status: text(row.status),
      status_label: labelOf(CHANGE_STATUS_LABELS, row.status),
      material_id: row.material_id === null || row.material_id === undefined ? null : int(row.material_id),
      material_code: text(row.material_code),
      material_name: text(row.material_name),
      applicant: text(row.applicant),
      reason: text(row.reason),
      description: text(row.description),
      effective_date: text(row.effective_date),
      reviewer: text(row.reviewer),
      reviewed_at: text(row.reviewed_at),
      review_comment: text(row.review_comment),
      applied_at: text(row.applied_at),
      created_at: text(row.created_at),
      updated_at: text(row.updated_at),
      item_count: items.length,
      affected_objects: items.map((item) => item.item_type_label + ' ' + item.item_code +
        (item.new_version ? ' → ' + item.new_version : '')).join('；'),
      items,
    }
  })
}

/**
 * 产品详情：返回产品摘要、BOM 列表与版本快照、多级结构树、图文档（含文件版本）、
 * 工程变更（含受影响对象）与风险提示。物料存在即可打开，没有 PLM 关系时各分区为空。
 */
export function getPlmProduct(db, idInput, query = {}) {
  const materialId = int(idInput)
  if (materialId < 1) throw new Error('物料 ID 不合法：' + text(idInput))
  const material = get(db, 'SELECT id, code, name, spec, unit, category, status FROM materials WHERE id = ?', [materialId])
  if (!material) throw new Error('物料不存在：' + text(idInput))
  const input = query && typeof query === 'object' ? query : {}
  const asOf = normalizeDate(input.asOf, '基准日期') || today()
  const depth = Math.min(MAX_TREE_DEPTH, Math.max(1, int(input.depth, DEFAULT_TREE_DEPTH)))
  const bomRows = all(db, 'SELECT * FROM boms WHERE material_id = ? ORDER BY id DESC', [materialId])
  const versionRows = bomVersionsOfMaterials(db, [materialId]).get(materialId) || []
  const docRows = documentsOfMaterials(db, [materialId]).get(materialId) || []
  const changeMap = changesOfMaterials(db, [materialId]).get(materialId) || new Map()
  const product = buildProductRow(Object.assign({}, material, { last_change_at: lastChangeAtOf(db, materialId) }), {
    asOf,
    bomRows,
    versionRows,
    docRows,
    changeRows: Array.from(changeMap.values()),
  })
  const structure = structureOfProduct(db, materialId, asOf, depth)
  const boms = bomsDetailOfProduct(db, materialId, asOf, structure)
  const bomVersions = bomVersionsDetailOfProduct(db, materialId)
  const documents = documentsDetailOfProduct(db, materialId)
  const changes = changesDetailOfProduct(db, materialId)
  const warnings = []
  if (!boms.length) warnings.push('该产品还没有 BOM，无法展开多级产品结构。')
  if (boms.length && product.bom_effective_status !== 'effective' && product.bom_effective_status !== 'unset') {
    warnings.push('该产品的启用 BOM 在基准日 ' + asOf + ' 均未生效（' + product.bom_effective_label + '），结构仅供参考。')
  }
  if (!documents.length) warnings.push('该产品还没有登记图文档。')
  else if (!product.released_doc_count) warnings.push('该产品的图文档均未发布，生产现场没有受控版本。')
  if (product.change_approved) {
    warnings.push('有 ' + product.change_approved + ' 张已批准的工程变更尚未应用，应用后才会更新 BOM 与图文档版本。')
  }
  if (structure && structure.selection !== 'effective') {
    warnings.push('当前结构树根节点为「' + structure.selection_label + '」，不是基准日生效版本。')
  }
  return {
    as_of: asOf,
    depth,
    product,
    boms,
    bom_versions: bomVersions,
    structure,
    documents,
    changes,
    risks: product.risks,
    warnings: uniqueList(warnings),
  }
}
