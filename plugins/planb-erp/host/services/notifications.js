/**
 * 站内消息中心：审批待办、审批结论与系统通知的写入、查询与已读状态。
 *
 * 消息按「指定用户」或「角色广播」两种口径投递：user_id 有值时只对该用户可见，
 * 否则按 role 匹配当前操作员角色；已读状态只影响本人（角色广播的每条消息也按行记录 read_at，
 * 同角色多个操作员各自标记已读互不影响）。审批流程只负责触发通知，通知失败不改变审批结论。
 *
 * 去重口径：同一接收人、同一事件（type + link_page + link_id + title）只保留一条，
 * 便于重复触发（回填、并发重入）不产生重复提醒；发起新审批会生成新的申请 id，因此不会被误判为重复。
 */
import { all, get, int, nowStamp, run, text } from './common.js'

export const NOTIFICATION_TYPES = ['approval', 'submit', 'approve', 'reject', 'cancel', 'system']
export const NOTIFICATION_LEVELS = ['info', 'warning', 'danger']

export const NOTIFICATION_TYPE_LABELS = {
  approval: '待审批',
  submit: '提交回执',
  approve: '审批通过',
  reject: '审批驳回',
  cancel: '审批撤销',
  system: '系统通知',
}

export const NOTIFICATION_LEVEL_LABELS = {
  info: '提示',
  warning: '关注',
  danger: '预警',
}

const MAX_PAGE_SIZE = 200

export function notificationTypeLabel(type) {
  return NOTIFICATION_TYPE_LABELS[text(type)] || text(type)
}

export function notificationLevelLabel(level) {
  return NOTIFICATION_LEVEL_LABELS[text(level)] || text(level)
}

function parseJsonArray(input) {
  if (Array.isArray(input)) return input
  return text(input).split(',')
}

/** 角色列表按逗号或数组传入，去空去重；角色 code 由调用方保证（审批流程已校验审批角色）。 */
function rolesOf(input) {
  const roles = []
  for (const item of parseJsonArray(input)) {
    const role = text(item)
    if (role && !roles.includes(role)) roles.push(role)
  }
  return roles
}

function actorOf(input) {
  const source = input && typeof input === 'object' ? input : {}
  const id = int(source.id)
  const role = text(source.role)
  return { id, role }
}

/** 当前操作员的消息可见范围：指定用户本人，或按角色广播且未指定用户的消息。 */
function recipientClause(actor) {
  const source = actorOf(actor)
  return {
    sql: '(user_id = ? OR (user_id IS NULL AND role = ?))',
    params: [source.id, source.role],
  }
}

function assertActor(actor) {
  const source = actorOf(actor)
  if (!source.role && !source.id) throw new Error('缺少当前操作员，无法读取消息。')
  return source
}

function pageParamOf(value, name, fallback, min, max) {
  const raw = text(value)
  if (!raw) return fallback
  if (!/^\d+$/.test(raw)) throw new Error('分页参数不合法：' + name + '=' + raw)
  const number = Number(raw)
  if (number < min || number > max) {
    throw new Error('分页参数不合法：' + name + ' 需在 ' + min + '–' + max + ' 之间')
  }
  return number
}

function unreadParamOf(value) {
  if (value === undefined || value === null || value === '') return false
  if (value === true || value === 1 || value === '1' || value === 'true') return true
  if (value === false || value === 0 || value === '0' || value === 'false') return false
  throw new Error('未读筛选参数不合法：' + text(value))
}

function typeParamOf(value) {
  const raw = text(value)
  if (!raw) return ''
  if (!NOTIFICATION_TYPES.includes(raw)) throw new Error('通知类型不合法：' + raw)
  return raw
}

function levelParamOf(value) {
  const raw = text(value, 'info')
  if (!NOTIFICATION_LEVELS.includes(raw)) throw new Error('通知级别不合法：' + raw)
  return raw
}

function linkIdOf(value) {
  if (value === undefined || value === null || value === '') return null
  const id = int(value)
  if (!id || id < 1) throw new Error('来源记录 ID 不合法：' + text(value))
  return id
}

/** 统一消息行：解析已读状态并补中文标签，前端不再各自维护字典。 */
export function notificationRowOf(row) {
  if (!row) return null
  return {
    ...row,
    type_label: notificationTypeLabel(row.type),
    level_label: notificationLevelLabel(row.level),
    is_read: Boolean(text(row.read_at)),
    link_page: text(row.link_page),
    link_id: row.link_id === null || row.link_id === undefined ? null : int(row.link_id),
  }
}

function existingOf(db, recipient, payload) {
  const userTarget = recipient.user_id === null || recipient.user_id === undefined
  const sql = 'SELECT * FROM notifications WHERE type = ? AND link_page = ? AND COALESCE(link_id, 0) = ? AND title = ? AND user_id IS ' +
    (userTarget ? 'NULL' : '?') + ' AND role = ?'
  const params = [payload.type, payload.link_page, payload.link_id || 0, payload.title]
  if (!userTarget) params.push(recipient.user_id)
  params.push(recipient.role)
  return get(db, sql, params)
}

/**
 * 批量投递通知：roles 为角色广播目标；payload.user_id 存在时改为指定用户投递（此时 roles 可留空）。
 * 返回写入条数与去重跳过条数，调用方据此判断是否产生了新提醒。
 */
export function notifyRoles(db, rolesInput, payloadInput = {}) {
  const payload = payloadInput && typeof payloadInput === 'object' ? payloadInput : {}
  const type = typeParamOf(payload.type || 'system')
  const level = levelParamOf(payload.level || 'info')
  const title = text(payload.title)
  if (!title) throw new Error('通知标题不能为空。')
  const content = text(payload.content)
  const linkPage = text(payload.link_page)
  const linkId = linkIdOf(payload.link_id)
  const at = text(payload.created_at, nowStamp())
  const userId = payload.user_id === undefined || payload.user_id === null || payload.user_id === ''
    ? null
    : int(payload.user_id)
  if (userId !== null && userId < 1) throw new Error('接收用户 ID 不合法：' + text(payload.user_id))

  const recipients = []
  if (userId !== null) {
    const user = get(db, 'SELECT id, role FROM users WHERE id = ?', [userId])
    if (!user) throw new Error('接收用户不存在：' + text(payload.user_id))
    recipients.push({ user_id: int(user.id), role: text(user.role) })
  }
  for (const role of rolesOf(rolesInput)) {
    if (!recipients.some((item) => item.user_id === null && item.role === role)) recipients.push({ user_id: null, role })
  }

  const base = { type, level, title, content, link_page: linkPage, link_id: linkId }
  const rows = []
  let skipped = 0
  for (const recipient of recipients) {
    if (existingOf(db, recipient, base)) {
      skipped += 1
      continue
    }
    const inserted = run(db, `INSERT INTO notifications
      (user_id, role, type, title, content, link_page, link_id, level, read_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`, [
      recipient.user_id, recipient.role, type, title, content, linkPage, linkId, level, at,
    ])
    rows.push(notificationRowOf(get(db, 'SELECT * FROM notifications WHERE id = ?', [Number(inserted.lastInsertRowid)])))
  }
  return { inserted: rows.length, skipped, rows }
}

/** 当前操作员未读消息数：消息中心与顶栏角标共用同一口径。 */
export function unreadNotifications(db, actorInput) {
  const actor = assertActor(actorInput)
  const recipient = recipientClause(actor)
  const row = get(db, 'SELECT COUNT(*) AS n FROM notifications WHERE read_at IS NULL AND ' + recipient.sql, recipient.params)
  return { unread_count: row ? int(row.n) : 0 }
}

/**
 * 消息列表：按 unread / type 过滤并分页，返回当前筛选下的总数与本人未读总数。
 * page 从 1 开始，pageSize 默认 20、上限 200；非法参数抛中文错误由路由返回 400。
 */
export function listNotifications(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const actor = assertActor(input.actor)
  const page = pageParamOf(input.page, 'page', 1, 1, 100000)
  const pageSize = pageParamOf(input.pageSize, 'pageSize', 20, 1, MAX_PAGE_SIZE)
  const unread = unreadParamOf(input.unread)
  const type = typeParamOf(input.type)
  const recipient = recipientClause(actor)

  const clauses = [recipient.sql]
  const params = [...recipient.params]
  if (unread) clauses.push('read_at IS NULL')
  if (type) {
    clauses.push('type = ?')
    params.push(type)
  }
  const where = ' WHERE ' + clauses.join(' AND ')
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM notifications' + where, params)
  const rows = all(db, 'SELECT * FROM notifications' + where +
    ' ORDER BY CASE WHEN read_at IS NULL THEN 0 ELSE 1 END, id DESC LIMIT ? OFFSET ?',
  [...params, pageSize, (page - 1) * pageSize])
  const unreadRow = get(db, 'SELECT COUNT(*) AS n FROM notifications WHERE read_at IS NULL AND ' + recipient.sql, recipient.params)
  return {
    rows: rows.map(notificationRowOf),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    unread_count: unreadRow ? int(unreadRow.n) : 0,
  }
}

/** 单条消息置为已读：只允许接收人本人操作，重复标记幂等。 */
export function markNotificationRead(db, actorInput, idInput) {
  const actor = assertActor(actorInput)
  const id = int(idInput)
  if (!id || id < 1) throw new Error('消息编号不合法：' + text(idInput))
  const row = get(db, 'SELECT * FROM notifications WHERE id = ?', [id])
  if (!row) throw new Error('消息不存在：' + id)
  const recipient = recipientClause(actor)
  const owned = get(db, 'SELECT id FROM notifications WHERE id = ? AND ' + recipient.sql, [id, ...recipient.params])
  if (!owned) throw new Error('消息不存在或不属于当前操作员：' + id)
  if (!text(row.read_at)) {
    run(db, 'UPDATE notifications SET read_at = ? WHERE id = ? AND read_at IS NULL', [nowStamp(), id])
  }
  return { row: notificationRowOf(get(db, 'SELECT * FROM notifications WHERE id = ?', [id])) }
}

/** 全部置为已读：只影响当前接收人的未读消息，返回本次更新条数与剩余未读数。 */
export function markAllNotificationsRead(db, actorInput) {
  const actor = assertActor(actorInput)
  const recipient = recipientClause(actor)
  const result = run(db, 'UPDATE notifications SET read_at = ? WHERE read_at IS NULL AND ' + recipient.sql,
    [nowStamp(), ...recipient.params])
  const updated = Number(result && result.changes ? result.changes : 0)
  return { updated, unread_count: 0 }
}
