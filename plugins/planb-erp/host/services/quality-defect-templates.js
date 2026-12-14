/**
 * 质量不良项检验模板服务：维护可复用的不良项清单，供检验标准与检验单导入。
 *
 * 模板按检验类型（来料 / 过程 / 成品 / 出货 / 首件 / 巡检）维护编码、名称、
 * 严重度与说明；导出与导入只复制条目快照，模板后续修改不回写已有标准或检验单。
 * 模板编码沿用 BT-期间-流水，可在设置里维护；内置四套常用模板在空闲账套首次
 * 读取时幂等补齐，并以 app_meta 标记保证用户改名或删除后不再重新生成。
 * 模板不是期间凭证，已结账期间也能维护；所有写操作在事务内完成。
 */
import {
  all, currentPeriod, get, int, nowStamp, pad, parseJson, run, text, transaction,
} from './common.js'

/**
 * 检验类型字典：与 host/services/quality.js 的 TYPE_LABELS 保持同一套编码，
 * 检验标准表单按 type 过滤可导入的模板，因此两侧不能各自扩展。
 */
export const TEMPLATE_TYPES = [
  { value: 'incoming', label: '来料检验', short: 'IQC' },
  { value: 'process', label: '过程检验', short: 'IPQC' },
  { value: 'final', label: '成品检验', short: 'FQC' },
  { value: 'outgoing', label: '出货检验', short: 'OQC' },
  { value: 'first_article', label: '首件检验', short: 'FAI' },
  { value: 'patrol', label: '巡检', short: 'PTI' },
]

const TYPE_LABELS = TEMPLATE_TYPES.reduce((map, item) => {
  map[item.value] = item.label
  return map
}, {})

const TYPE_ERROR = '检验类型只能是来料、过程、成品、出货、首件或巡检检验。'

export const TEMPLATE_STATUSES = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const STATUS_VALUES = TEMPLATE_STATUSES.map((item) => item.value)

export const DEFECT_SEVERITIES = [
  { value: 'minor', label: '轻微', tone: 'neutral' },
  { value: 'major', label: '严重', tone: 'amber' },
  { value: 'critical', label: '致命', tone: 'danger' },
]

const SEVERITY_VALUES = DEFECT_SEVERITIES.map((item) => item.value)

const MAX_ITEMS = 200
const CODE_MAX = 40
const NAME_MAX = 80
const DESCRIPTION_MAX = 200
const REMARK_MAX = 500

// 内置模板只补齐一次：标记落库后用户改名、停用或删除都不会被重新生成
const SEED_MARKER = 'quality_defect_template_seed'

/**
 * 内置常用模板：来料 / 过程 / 成品 / 出货各一套，条目按常见制造缺陷整理，
 * 与演示检验标准的既有不良项编码不冲突的模板才是空清单的初始内容。
 */
const BUILTIN_TEMPLATES = [
  {
    inspection_type: 'incoming',
    name: '来料检验通用不良项模板',
    remark: '来料检验常用缺陷：外观、尺寸、材质、包装与标识。',
    items: [
      { code: 'D-01', name: '外观划伤', severity: 'minor', description: '表面划伤、压痕或碰伤' },
      { code: 'D-02', name: '尺寸超差', severity: 'major', description: '关键尺寸超出图纸公差' },
      { code: 'D-03', name: '材质不符', severity: 'critical', description: '材质牌号或硬度与要求不符' },
      { code: 'D-04', name: '包装破损', severity: 'minor', description: '外包装破损、受潮或数量短缺' },
      { code: 'D-05', name: '标识错误', severity: 'major', description: '物料标签、批次或规格标识错误' },
    ],
  },
  {
    inspection_type: 'process',
    name: '过程检验通用不良项模板',
    remark: '过程检验常用缺陷：装配、导通、尺寸与外观。',
    items: [
      { code: 'D-11', name: '端子松动', severity: 'major', description: '端子压接不牢或退针' },
      { code: 'D-12', name: '导通不良', severity: 'critical', description: '回路不通或短路' },
      { code: 'D-13', name: '尺寸超差', severity: 'major', description: '工序尺寸超出工艺公差' },
      { code: 'D-14', name: '外观脏污', severity: 'minor', description: '产品表面脏污、异物或润滑油残留' },
      { code: 'D-15', name: '装配错位', severity: 'major', description: '零件装配位置或方向错误' },
    ],
  },
  {
    inspection_type: 'final',
    name: '成品检验通用不良项模板',
    remark: '成品检验常用缺陷：功能、外观、尺寸与标签。',
    items: [
      { code: 'D-21', name: '功能失效', severity: 'critical', description: '通电或功能测试不合格' },
      { code: 'D-22', name: '外观划伤', severity: 'minor', description: '成品表面划伤、凹陷或色差' },
      { code: 'D-23', name: '尺寸超差', severity: 'major', description: '成品关键尺寸超出规格' },
      { code: 'D-24', name: '标签错误', severity: 'major', description: '型号、批次或安规标签不一致' },
    ],
  },
  {
    inspection_type: 'outgoing',
    name: '出货检验通用不良项模板',
    remark: '出货检验常用缺陷：包装、标签单据、外观与数量。',
    items: [
      { code: 'D-31', name: '包装破损', severity: 'major', description: '外箱破损、封口不完整或堆码变形' },
      { code: 'D-32', name: '标签单据错误', severity: 'major', description: '唛头、条码或出货单据不一致' },
      { code: 'D-33', name: '外观脏污', severity: 'minor', description: '成品表面脏污或防护缺失' },
      { code: 'D-34', name: '数量短装', severity: 'critical', description: '实际装箱数量少于出货数量' },
    ],
  },
]

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

/** 账套当前会计期间：模板编码的期间段取公司当前期间，缺失时退回自然月。 */
function currentPeriodOf(db) {
  const row = get(db, 'SELECT current_period FROM company WHERE id = 1')
  const period = text(row && row.current_period)
  return /^\d{4}-\d{2}$/.test(period) ? period : currentPeriod()
}

/**
 * 模板编码：BT-YYYYMM-四位流水，按期间独立递增；取现有最大流水加一，
 * 手工编码占号后也不会重号。
 */
export function nextTemplateCode(db, period) {
  const month = /^\d{4}-\d{2}$/.test(text(period)) ? text(period) : currentPeriodOf(db)
  const stem = 'BT-' + month.replace('-', '') + '-'
  let max = 0
  for (const row of all(db, 'SELECT code FROM quality_defect_templates WHERE code LIKE ?', [stem + '%'])) {
    const suffix = String(row.code || '').slice(stem.length)
    if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix))
  }
  return stem + pad(max + 1, 4)
}

/**
 * 不良项条目校验：编码与名称必填，编码在模板内唯一，严重度只取轻微 / 严重 / 致命；
 * 全空行跳过，说明可选。条目顺序即模板展示顺序，导入标准时按顺序追加。
 */
function templateItemsOf(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('不良项清单必须是数组。')
  if (input.length > MAX_ITEMS) throw new Error('不良项不能超过 ' + MAX_ITEMS + ' 项。')
  const items = []
  const codes = new Set()
  input.forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const code = text(item.code)
    const name = text(item.name)
    const description = text(item.description)
    if (!code && !name && !description) return
    const rowLabel = '第 ' + (index + 1) + ' 行不良项'
    if (!name) throw new Error(rowLabel + '缺少名称。')
    if (!code) throw new Error(rowLabel + '缺少编码。')
    if (code.length > CODE_MAX) throw new Error(rowLabel + '编码不能超过 ' + CODE_MAX + ' 个字符。')
    if (name.length > NAME_MAX) throw new Error(rowLabel + '名称不能超过 ' + NAME_MAX + ' 个字符。')
    if (description.length > DESCRIPTION_MAX) throw new Error(rowLabel + '说明不能超过 ' + DESCRIPTION_MAX + ' 个字符。')
    if (codes.has(code)) throw new Error(rowLabel + '编码重复：' + code)
    codes.add(code)
    const severity = text(item.severity, 'minor')
    if (!SEVERITY_VALUES.includes(severity)) throw new Error('不良项严重度只能是轻微、严重或致命。')
    items.push({ code, name, severity, description })
  })
  return items
}

function itemCountsOf(items) {
  const counts = { minor: 0, major: 0, critical: 0 }
  for (const item of items) {
    const key = SEVERITY_VALUES.includes(item.severity) ? item.severity : 'minor'
    counts[key] += 1
  }
  return counts
}

/** 列表行：解析 items_json 后只保留展示字段，避免把整段 JSON 传给界面。 */
function listRowOf(row) {
  const result = { ...row }
  const items = parseJson(result.items_json, [])
  result.item_count = Array.isArray(items) ? items.length : 0
  result.severity_counts = itemCountsOf(Array.isArray(items) ? items : [])
  result.type_label = TYPE_LABELS[result.inspection_type] || result.inspection_type
  result.status_label = result.status === 'inactive' ? '停用' : '启用'
  delete result.items_json
  return result
}

/** 详情行：在列表行基础上展开 items，供编辑与导入使用。 */
function detailRowOf(row) {
  const result = listRowOf(row)
  const items = parseJson(row.items_json, [])
  result.items = (Array.isArray(items) ? items : []).map((item) => ({
    code: text(item && item.code),
    name: text(item && item.name),
    severity: SEVERITY_VALUES.includes(text(item && item.severity)) ? text(item.severity) : 'minor',
    description: text(item && item.description),
  }))
  result.item_count = result.items.length
  result.severity_counts = itemCountsOf(result.items)
  return result
}

/**
 * 按数值 ID 或编码取模板：页面用 ID，导入与外部集成可以直接用 BT 编码。
 * 找不到返回 null，由调用方给出中文错误。
 */
function templateRecordOf(db, value) {
  const raw = text(value)
  if (/^\d+$/.test(raw)) return get(db, 'SELECT * FROM quality_defect_templates WHERE id = ?', [int(raw)])
  if (!raw) return null
  return get(db, 'SELECT * FROM quality_defect_templates WHERE code = ?', [raw])
}

export function listQualityDefectTemplates(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const type = text(query.type)
  if (type) {
    if (!TYPE_LABELS[type]) throw new Error(TYPE_ERROR)
    clauses.push('inspection_type = ?')
    params.push(type)
  }
  const status = text(query.status)
  if (status) {
    if (!STATUS_VALUES.includes(status)) throw new Error('模板状态只能是启用或停用。')
    clauses.push('status = ?')
    params.push(status)
  }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(code LIKE ? OR name LIKE ? OR remark LIKE ? OR items_json LIKE ?)')
    const like = '%' + keyword + '%'
    params.push(like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM quality_defect_templates' + where, params)
  // 按检验流程顺序（来料 → 过程 → 成品 → 出货 → 首件 → 巡检）排列，同类再按编码
  const rows = all(db, 'SELECT * FROM quality_defect_templates' + where +
    " ORDER BY CASE inspection_type WHEN 'incoming' THEN 1 WHEN 'process' THEN 2 WHEN 'final' THEN 3" +
    " WHEN 'outgoing' THEN 4 WHEN 'first_article' THEN 5 WHEN 'patrol' THEN 6 ELSE 9 END ASC, code ASC" +
    ' LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
    .map((row) => listRowOf(row))
  let itemCount = 0
  for (const row of all(db, 'SELECT items_json FROM quality_defect_templates' + where, params)) {
    const items = parseJson(row.items_json, [])
    itemCount += Array.isArray(items) ? items.length : 0
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active,
      COALESCE(SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END), 0) AS inactive` +
    ' FROM quality_defect_templates' + where, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      active: summaryRow ? Number(summaryRow.active) : 0,
      inactive: summaryRow ? Number(summaryRow.inactive) : 0,
      item_count: itemCount,
    },
  }
}

export function getQualityDefectTemplate(store, value) {
  const db = store.requireDb()
  const row = templateRecordOf(db, value)
  if (!row) throw new Error('不良项模板不存在。')
  return { row: detailRowOf(row) }
}

/**
 * 新建或修改模板：名称必填且不超过 80 字，检验类型与状态取字典值；
 * 不良项至少一项，编码与名称必填、编码模板内唯一。编码留空自动生成。
 */
export function saveQualityDefectTemplate(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? templateRecordOf(db, id) : null
    if (id && !current) throw new Error('不良项模板不存在。')
    const name = text(body.name)
    if (!name) throw new Error('请填写模板名称。')
    if (name.length > NAME_MAX) throw new Error('模板名称不能超过 ' + NAME_MAX + ' 个字符。')
    const inspectionType = text(body.inspection_type, current ? current.inspection_type : 'incoming')
    if (!TYPE_LABELS[inspectionType]) throw new Error(TYPE_ERROR)
    const status = text(body.status, current ? current.status : 'active')
    if (!STATUS_VALUES.includes(status)) throw new Error('模板状态只能是启用或停用。')
    // 说明允许省略：修改时省略表示保留原说明，传空串才清空
    const remark = body.remark === undefined ? text(current ? current.remark : '') : text(body.remark)
    if (remark.length > REMARK_MAX) throw new Error('模板说明不能超过 ' + REMARK_MAX + ' 个字符。')
    const sourceItems = body.items === undefined ? parseJson(current ? current.items_json : '[]', []) : body.items
    const items = templateItemsOf(sourceItems)
    if (!items.length) throw new Error('请至少维护一项不良项。')
    let code = text(body.code) || (current ? text(current.code) : '')
    if (!code) code = nextTemplateCode(db, currentPeriodOf(db))
    if (code.length > CODE_MAX) throw new Error('模板编码不能超过 ' + CODE_MAX + ' 个字符。')
    const duplicate = get(db, 'SELECT id FROM quality_defect_templates WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== id) throw new Error('不良项模板编码已存在：' + code)
    const itemsJson = JSON.stringify(items)
    let templateId = id
    if (id) {
      run(db, `UPDATE quality_defect_templates SET code = ?, name = ?, inspection_type = ?, items_json = ?,
        status = ?, remark = ?, updated_at = ? WHERE id = ?`,
      [code, name, inspectionType, itemsJson, status, remark, nowStamp(), id])
    } else {
      templateId = insert(db, 'quality_defect_templates', {
        code,
        name,
        inspection_type: inspectionType,
        items_json: itemsJson,
        status,
        remark,
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
    }
    return { row: detailRowOf(templateRecordOf(db, templateId)) }
  })
}

export function deleteQualityDefectTemplate(store, value) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = templateRecordOf(db, value)
    if (!row) throw new Error('不良项模板不存在。')
    run(db, 'DELETE FROM quality_defect_templates WHERE id = ?', [Number(row.id)])
    return { deleted: true, id: Number(row.id), code: text(row.code), name: text(row.name) }
  })
}

/**
 * 内置模板幂等补齐：读取模板前调用。app_meta 标记存在时直接跳过，
 * 因此用户改名、停用或删除内置模板后都不会被重新生成；标记不存在时按
 * 「名称 + 检验类型」查重后只补缺失的模板，已有用户模板原样保留。
 */
export function ensureBuiltinDefectTemplates(store) {
  const db = store.requireDb()
  const marker = get(db, 'SELECT value FROM app_meta WHERE key = ?', [SEED_MARKER])
  if (marker && text(marker.value) === '1') return { seeded: false, created: 0, templates: [], reason: '已初始化' }
  const period = currentPeriodOf(db)
  const created = transaction(db, () => {
    const rows = []
    for (const preset of BUILTIN_TEMPLATES) {
      const exists = get(db, 'SELECT id FROM quality_defect_templates WHERE name = ? AND inspection_type = ?',
        [preset.name, preset.inspection_type])
      if (exists) continue
      const code = nextTemplateCode(db, period)
      const id = insert(db, 'quality_defect_templates', {
        code,
        name: preset.name,
        inspection_type: preset.inspection_type,
        items_json: JSON.stringify(preset.items),
        status: 'active',
        remark: preset.remark,
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
      rows.push({ id, code, name: preset.name, inspection_type: preset.inspection_type })
    }
    run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [SEED_MARKER, '1'])
    return rows
  })
  return {
    seeded: created.length > 0,
    created: created.length,
    templates: created,
    reason: created.length ? '' : '已有同名内置模板',
  }
}

/** 模板页字典：检验类型、状态、严重度、编码规则与下一个可用编码。 */
export function qualityDefectTemplateMeta(store) {
  const db = store.requireDb()
  const period = currentPeriodOf(db)
  const marker = get(db, 'SELECT value FROM app_meta WHERE key = ?', [SEED_MARKER])
  const countRow = get(db, 'SELECT COUNT(*) AS n FROM quality_defect_templates')
  return {
    inspection_types: TEMPLATE_TYPES,
    statuses: TEMPLATE_STATUSES,
    severities: DEFECT_SEVERITIES,
    item_limits: { max_items: MAX_ITEMS, code_max: CODE_MAX, name_max: NAME_MAX, description_max: DESCRIPTION_MAX },
    code_pattern: 'BT-YYYYMM-####',
    period,
    next_code: nextTemplateCode(db, period),
    template_count: countRow ? Number(countRow.n) : 0,
    builtin_seeded: Boolean(marker && text(marker.value) === '1'),
  }
}
