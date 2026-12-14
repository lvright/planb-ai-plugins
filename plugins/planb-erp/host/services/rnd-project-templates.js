/**
 * 研发项目模板服务：模板主档、任务清单与里程碑清单。
 *
 * 模板只描述「一类研发项目应该怎么拆」：初始阶段、每条任务的默认负责人 / 工期天数 /
 * 交付物，以及每条里程碑的阶段门 / 相对开始日期的天数 / 交付物。模板本身不保存日期，
 * 项目创建时按项目计划开始日期与任务工期顺序推算出任务起止日期、按相对天数推算里程碑
 * 计划日期，生成后仍可逐条调整；因此模板变更不会回写已创建的项目。
 *
 * 编码按 RT-期间-四位流水 自动生成；标准 NPI 模板用 app_meta 标记幂等补齐，
 * 打开账套后首次读取模板列表时自动落库，重复调用不会重复插入。
 */
import {
  all, currentPeriod, get, int, nextNumber, nowStamp, parseJson, round2, run, text,
  transaction,
} from './common.js'

export const RND_TEMPLATE_STATUSES = ['active', 'inactive']

/** 模板阶段与项目阶段共用一套取值；改这里时同步 services/rnd-projects.js 的 RND_PROJECT_PHASES。 */
export const RND_TEMPLATE_PHASES = ['concept', 'design', 'prototype', 'verification', 'release']

const TEMPLATE_STATUS_LABELS = { active: '启用', inactive: '停用' }
const PHASE_LABELS = {
  concept: '概念', design: '设计', prototype: '样机', verification: '验证', release: '量产导入',
}

/** 模板条目上限：避免一次导入把 JSON 撑大，也保证项目套用时的任务数量可控。 */
const MAX_TASKS = 60
const MAX_MILESTONES = 40
const MAX_DURATION_DAYS = 365
const MAX_OFFSET_DAYS = 1000

export const RND_TEMPLATE_META = {
  statuses: RND_TEMPLATE_STATUSES.map((id) => ({ id, label: TEMPLATE_STATUS_LABELS[id] })),
  phases: RND_TEMPLATE_PHASES.map((id) => ({ id, label: PHASE_LABELS[id] })),
  taskFields: [
    { key: 'name', label: '任务名称', required: true },
    { key: 'owner', label: '默认负责人' },
    { key: 'duration_days', label: '工期天数', unit: '天' },
    { key: 'deliverable', label: '交付物' },
  ],
  milestoneFields: [
    { key: 'name', label: '里程碑名称', required: true },
    { key: 'gate', label: '阶段门' },
    { key: 'offset_days', label: '相对天数', unit: '天' },
    { key: 'deliverable', label: '交付物' },
  ],
  limits: { tasks: MAX_TASKS, milestones: MAX_MILESTONES, duration_days: MAX_DURATION_DAYS, offset_days: MAX_OFFSET_DAYS },
  note: '模板用于创建研发项目：套用后按模板阶段、任务工期与里程碑相对天数生成任务与里程碑，生成后仍可在项目内调整。',
}

/**
 * 标准 NPI 模板：概念 → 设计 → 样机 → 验证 → 量产导入，覆盖硬件产品研发的常见阶段。
 * 工期按自然日顺序累加，里程碑相对天数与任务累计边界对齐，套用后任务与里程碑日期自洽。
 */
const NPI_TEMPLATE = {
  name: '标准 NPI 研发项目模板',
  description: '硬件产品标准新产品导入（NPI）流程：需求分析、概念与详细设计、样机试制、设计验证到量产导入，含阶段评审里程碑。',
  phase: 'concept',
  tasks: [
    { name: '市场需求与竞品分析', owner: '产品经理', duration_days: 5, deliverable: '市场需求说明书' },
    { name: '产品规格与立项评审', owner: '产品经理', duration_days: 3, deliverable: '立项评审记录' },
    { name: '概念方案设计', owner: '系统工程师', duration_days: 7, deliverable: '概念方案书' },
    { name: '结构详细设计', owner: '结构工程师', duration_days: 12, deliverable: '3D 模型与工程图' },
    { name: '电气与软件设计', owner: '电子工程师', duration_days: 12, deliverable: '电气原理图与固件版本' },
    { name: '样机试制', owner: '工艺工程师', duration_days: 10, deliverable: '样机与试制记录' },
    { name: '设计验证与可靠性测试', owner: '测试工程师', duration_days: 10, deliverable: '设计验证测试报告' },
    { name: '设计变更与问题闭环', owner: '研发主管', duration_days: 5, deliverable: '问题清单与工程变更单' },
    { name: '小批试产与工艺确认', owner: '工艺工程师', duration_days: 8, deliverable: '试产总结' },
    { name: '量产导入评审', owner: '质量工程师', duration_days: 3, deliverable: '量产放行单' },
  ],
  milestones: [
    { name: '概念评审通过', gate: '概念评审', offset_days: 8, deliverable: '概念方案书' },
    { name: '设计冻结', gate: '设计评审', offset_days: 27, deliverable: '设计冻结清单' },
    { name: '样机试制完成', gate: '样机评审', offset_days: 37, deliverable: '样机验收记录' },
    { name: '设计验证通过', gate: '验证评审', offset_days: 47, deliverable: '设计验证报告' },
    { name: '量产导入放行', gate: '量产评审', offset_days: 65, deliverable: '量产放行单' },
  ],
}

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

function idOf(input, label) {
  const id = int(input)
  if (id < 1) throw new Error(label + ' ID 不合法：' + text(input))
  return id
}

function statusOf(input, fallback = 'active') {
  const value = text(input, fallback)
  if (!RND_TEMPLATE_STATUSES.includes(value)) {
    throw new Error('模板状态不合法：' + (value || '未填写') + '（可选 active / inactive）')
  }
  return value
}

function phaseOf(input, fallback = 'concept') {
  const value = text(input, fallback)
  if (!RND_TEMPLATE_PHASES.includes(value)) {
    throw new Error('模板阶段不合法：' + (value || '未填写') + '（可选 ' + RND_TEMPLATE_PHASES.join(' / ') + '）')
  }
  return value
}

function durationOf(input, name) {
  const raw = input === undefined || input === null || input === '' ? 1 : int(input)
  if (raw < 1 || raw > MAX_DURATION_DAYS) {
    throw new Error('模板任务「' + name + '」工期天数必须是 1 到 ' + MAX_DURATION_DAYS + ' 之间的整数。')
  }
  return raw
}

function offsetOf(input, name) {
  const raw = input === undefined || input === null || input === '' ? 0 : int(input)
  if (raw < 0 || raw > MAX_OFFSET_DAYS) {
    throw new Error('模板里程碑「' + name + '」相对天数必须是 0 到 ' + MAX_OFFSET_DAYS + ' 之间的整数。')
  }
  return raw
}

/** 任务清单归一化：只保留契约字段，顺序即项目套用后的任务序号。 */
function normalizeTasks(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('模板任务清单必须是数组。')
  if (input.length > MAX_TASKS) throw new Error('模板任务最多 ' + MAX_TASKS + ' 条。')
  return input.map((item, index) => {
    const source = item && typeof item === 'object' ? item : {}
    const name = text(source.name)
    if (!name) throw new Error('第 ' + (index + 1) + ' 条模板任务缺少任务名称。')
    return {
      name,
      owner: text(source.owner),
      duration_days: durationOf(source.duration_days, name),
      deliverable: text(source.deliverable),
    }
  })
}

/** 里程碑清单归一化：相对天数相对项目计划开始日期，0 表示开始当天。 */
function normalizeMilestones(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('模板里程碑清单必须是数组。')
  if (input.length > MAX_MILESTONES) throw new Error('模板里程碑最多 ' + MAX_MILESTONES + ' 条。')
  return input.map((item, index) => {
    const source = item && typeof item === 'object' ? item : {}
    const name = text(source.name)
    if (!name) throw new Error('第 ' + (index + 1) + ' 条模板里程碑缺少名称。')
    return {
      name,
      gate: text(source.gate === undefined ? source.gate_role : source.gate),
      offset_days: offsetOf(source.offset_days, name),
      deliverable: text(source.deliverable),
    }
  })
}

function tasksOfRow(row) {
  const parsed = parseJson(row && row.tasks_json, [])
  if (!Array.isArray(parsed)) return []
  const result = []
  for (const item of parsed) {
    const source = item && typeof item === 'object' ? item : {}
    const name = text(source.name)
    if (!name) continue
    result.push({
      name,
      owner: text(source.owner),
      duration_days: Math.max(1, int(source.duration_days, 1)),
      deliverable: text(source.deliverable),
    })
  }
  return result
}

function milestonesOfRow(row) {
  const parsed = parseJson(row && row.milestones_json, [])
  if (!Array.isArray(parsed)) return []
  const result = []
  for (const item of parsed) {
    const source = item && typeof item === 'object' ? item : {}
    const name = text(source.name)
    if (!name) continue
    result.push({
      name,
      gate: text(source.gate === undefined ? source.gate_role : source.gate),
      offset_days: Math.max(0, int(source.offset_days, 0)),
      deliverable: text(source.deliverable),
    })
  }
  return result
}

/**
 * 模板编码：RT-期间-四位流水。模板表的编码列名是 code，不能用按 number 列对齐的
 * nextDocumentNumber，这里先按现有 RT 编码对齐流水，再复用通用取号。
 */
function nextTemplateCode(db) {
  const period = currentPeriod()
  const key = 'RT:' + period
  const sequence = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  if (!sequence || sequence.period !== period) {
    const stem = 'RT-' + period.replace('-', '') + '-'
    let max = 0
    for (const row of all(db, 'SELECT code FROM rnd_project_templates WHERE code LIKE ?', [stem + '%'])) {
      const suffix = String(row.code).slice(stem.length)
      if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix))
    }
    if (max > 0) {
      run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value', [key, period, max])
    }
  }
  return nextNumber(db, 'RT', period)
}

/** 模板计划跨度：任务工期合计与里程碑最大相对天数取大者，用于列表展示。 */
function spanOf(tasks, milestones) {
  let taskDays = 0
  for (const task of tasks) taskDays += task.duration_days
  let milestoneDays = 0
  for (const milestone of milestones) milestoneDays = Math.max(milestoneDays, milestone.offset_days)
  return Math.max(taskDays, milestoneDays)
}

function rowView(row) {
  const tasks = tasksOfRow(row)
  const milestones = milestonesOfRow(row)
  const status = text(row.status, 'active')
  return {
    id: int(row.id),
    code: text(row.code),
    name: text(row.name),
    description: text(row.description),
    phase: text(row.phase, 'concept'),
    phase_label: labelOf(PHASE_LABELS, row.phase),
    status,
    status_label: labelOf(TEMPLATE_STATUS_LABELS, status),
    task_total: tasks.length,
    milestone_total: milestones.length,
    task_days: tasks.reduce((sum, task) => round2(sum + task.duration_days), 0),
    plan_days: spanOf(tasks, milestones),
    created_at: text(row.created_at),
    updated_at: text(row.updated_at),
  }
}

function detailRow(row) {
  return {
    ...rowView(row),
    tasks: tasksOfRow(row),
    milestones: milestonesOfRow(row),
  }
}

function templateRowOf(db, idInput) {
  return get(db, 'SELECT * FROM rnd_project_templates WHERE id = ?', [idOf(idInput, '研发项目模板')])
}

function mustTemplate(db, idInput) {
  const row = templateRowOf(db, idInput)
  if (!row) throw new Error('研发项目模板不存在：' + text(idInput))
  return row
}

function usageOf(db, id) {
  const row = get(db, 'SELECT COUNT(*) AS n FROM rnd_projects WHERE template_id = ?', [int(id)])
  return row ? int(row.n) : 0
}

/**
 * 种子幂等标记：只补一次；用户删掉标准模板后不再自动回流，避免与人工维护冲突。
 * 列表读取前调用，保证打开账套就能选到标准 NPI 模板。
 */
export function ensureTemplateSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'rnd_project_template_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  return transaction(db, () => {
    const stamp = nowStamp()
    const code = nextTemplateCode(db)
    const inserted = run(db, 'INSERT INTO rnd_project_templates (code, name, description, phase, tasks_json, milestones_json, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, \'active\', ?, ?)', [
      code, NPI_TEMPLATE.name, NPI_TEMPLATE.description, NPI_TEMPLATE.phase,
      JSON.stringify(NPI_TEMPLATE.tasks), JSON.stringify(NPI_TEMPLATE.milestones), stamp, stamp,
    ])
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('rnd_project_template_seed', '1')")
    return { seeded: true, template_id: Number(inserted.lastInsertRowid), code }
  })
}

/* 查询：模板列表与详情 */

export function listTemplates(db, query = {}) {
  ensureTemplateSeed(db)
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const status = text(input.status)
  if (status) {
    if (!RND_TEMPLATE_STATUSES.includes(status)) throw new Error('模板状态不合法：' + status)
    clauses.push('status = ?')
    params.push(status)
  }
  const phase = text(input.phase)
  if (phase) {
    if (!RND_TEMPLATE_PHASES.includes(phase)) throw new Error('模板阶段不合法：' + phase)
    clauses.push('phase = ?')
    params.push(phase)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(code LIKE ? OR name LIKE ? OR description LIKE ?)')
    params.push(like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(200, Math.max(1, int(input.pageSize, 50)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM rnd_project_templates' + where, params)
  const rows = all(db, 'SELECT * FROM rnd_project_templates' + where + ' ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?',
    [...params, pageSize, (page - 1) * pageSize])
  const summaryRow = get(db, 'SELECT COUNT(*) AS total, '
    + "COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active, "
    + "COALESCE(SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END), 0) AS inactive "
    + 'FROM rnd_project_templates')
  // 任务 / 里程碑条目总数需要展开 JSON，模板数量很少，这里一次性统计给页面 KPI 用
  let taskItems = 0
  let milestoneItems = 0
  for (const row of all(db, 'SELECT tasks_json, milestones_json FROM rnd_project_templates')) {
    taskItems += tasksOfRow(row).length
    milestoneItems += milestonesOfRow(row).length
  }
  return {
    rows: rows.map((row) => rowView(row)),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: summaryRow ? int(summaryRow.total) : 0,
      active: summaryRow ? int(summaryRow.active) : 0,
      inactive: summaryRow ? int(summaryRow.inactive) : 0,
      task_items: taskItems,
      milestone_items: milestoneItems,
    },
  }
}

/** 模板详情：含任务与里程碑清单，供编辑抽屉与项目套用读取。 */
export function getTemplate(db, idInput) {
  const row = mustTemplate(db, idInput)
  return detailRow(row)
}

/** 项目创建套用模板：返回模板详情并校验状态，停用模板不允许套用。 */
export function getTemplateForApply(db, idInput) {
  const detail = getTemplate(db, idInput)
  if (detail.status !== 'active') throw new Error('研发项目模板已停用，不能用于创建项目：' + detail.name)
  return detail
}

/* 模板写操作：新建、修改与删除 */

export function createTemplate(db, body) {
  const input = body && typeof body === 'object' ? body : {}
  const name = text(input.name)
  if (!name) throw new Error('请填写模板名称。')
  const phase = phaseOf(input.phase, 'concept')
  const status = statusOf(input.status, 'active')
  const tasks = normalizeTasks(input.tasks)
  const milestones = normalizeMilestones(input.milestones)
  const stamp = nowStamp()
  const code = nextTemplateCode(db)
  const inserted = run(db, 'INSERT INTO rnd_project_templates (code, name, description, phase, tasks_json, milestones_json, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    code, name, text(input.description), phase,
    JSON.stringify(tasks), JSON.stringify(milestones), status, stamp, stamp,
  ])
  return getTemplate(db, Number(inserted.lastInsertRowid))
}

/** 局部更新：只处理传入字段；任务 / 里程碑数组整体替换，其余字段单独覆盖。 */
export function saveTemplate(db, idInput, body) {
  const template = mustTemplate(db, idInput)
  const input = body && typeof body === 'object' ? body : {}
  const patch = {}
  if (input.name !== undefined) {
    const name = text(input.name)
    if (!name) throw new Error('请填写模板名称。')
    patch.name = name
  }
  if (input.description !== undefined) patch.description = text(input.description)
  if (input.phase !== undefined) patch.phase = phaseOf(input.phase, text(template.phase, 'concept'))
  if (input.status !== undefined) patch.status = statusOf(input.status, text(template.status, 'active'))
  if (input.tasks !== undefined) patch.tasks_json = JSON.stringify(normalizeTasks(input.tasks))
  if (input.milestones !== undefined) patch.milestones_json = JSON.stringify(normalizeMilestones(input.milestones))
  if (Object.keys(patch).length) {
    patch.updated_at = nowStamp()
    const columns = Object.keys(patch)
    run(db, 'UPDATE rnd_project_templates SET ' + columns.map((column) => column + ' = ?').join(', ') + ' WHERE id = ?',
      [...columns.map((column) => patch[column]), int(template.id)])
  }
  return getTemplate(db, template.id)
}

/** 删除模板：被研发项目引用时改为停用，避免项目上的模板来源变成悬空引用。 */
export function deleteTemplate(db, idInput) {
  const template = mustTemplate(db, idInput)
  const used = usageOf(db, template.id)
  if (used > 0) {
    throw new Error('模板「' + text(template.name) + '」已被 ' + used + ' 个研发项目引用，不能删除；如不再使用请改为停用。')
  }
  run(db, 'DELETE FROM rnd_project_templates WHERE id = ?', [int(template.id)])
  return { id: int(template.id), code: text(template.code), name: text(template.name) }
}
