/**
 * 登录与账号关系服务：密码哈希、登录 / 登出 / 改密、角色矩阵、账户管理，以及用户与员工关联。
 *
 * 演示版不在宿主强制全局 API token：token 只是登录响应里的会话标识并写入审计，写接口仍按
 * 当前操作员角色校验，因此登录门卫在客户端；宿主身份保存在每个账套的 app_meta.current_user_id。
 * 密码使用 scrypt 加盐哈希；旧账套没有密码的账号在打开时补演示密码，便于直接登录体验。
 */
import crypto from 'node:crypto'
import { all, get, int, nowStamp, parseJson, run, text, transaction } from './common.js'

export const DEMO_PASSWORD = '123456'
export const PASSWORD_MIN_LENGTH = 6

const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{2,32}$/

export function randomSalt() {
  return crypto.randomBytes(16).toString('hex')
}

/** scrypt 加盐哈希：每次保存生成新盐，保存 salt 与 hash 两列，校验时按同一盐重算。 */
export function hashPassword(password, salt) {
  const actualSalt = text(salt) || randomSalt()
  const hash = crypto.scryptSync(text(password), actualSalt, 32).toString('hex')
  return { hash, salt: actualSalt }
}

export function verifyPassword(password, hash, salt) {
  const expected = text(hash)
  if (!expected) return false
  try {
    const actual = crypto.scryptSync(text(password), text(salt), 32)
    const stored = Buffer.from(expected, 'hex')
    return stored.length === actual.length && crypto.timingSafeEqual(stored, actual)
  } catch {
    return false
  }
}

/** 登录返回的会话 token：随机串，只用于前端 sessionStorage 标识并写审计，不参与宿主鉴权。 */
export function randomToken() {
  return crypto.randomBytes(24).toString('hex')
}

function currentUserIdOf(store) {
  try { return int(store.meta('current_user_id')) } catch { return 0 }
}

function organizationOf(store) {
  try {
    const info = store.info()
    return info && info.organization ? info.organization : null
  } catch {
    return null
  }
}

function roleRowsOf(db) {
  return all(db, 'SELECT * FROM roles ORDER BY id')
}

function roleMapOf(db) {
  const map = new Map()
  for (const row of roleRowsOf(db)) map.set(text(row.code), row)
  return map
}

function roleNameOf(db, code) {
  const row = get(db, 'SELECT name FROM roles WHERE code = ?', [text(code)])
  return row ? text(row.name, text(code)) : text(code)
}

export function roleOfCode(db, code) {
  return get(db, 'SELECT * FROM roles WHERE code = ?', [text(code)])
}

/** 角色拥有的权限 key 列表：以 roles 表为准；缺表时退回 store 的静态权限矩阵。 */
export function permissionsOfRole(db, code) {
  const row = roleOfCode(db, code)
  if (!row) return []
  const keys = parseJson(row.permissions_json, [])
  return Array.isArray(keys) ? keys.map((item) => text(item)).filter(Boolean) : []
}

function roleApiOf(db, code) {
  const row = roleOfCode(db, code)
  if (!row) return { code: text(code), name: text(code), description: '', permissions: [] }
  return {
    id: int(row.id),
    code: text(row.code),
    name: text(row.name, text(row.code)),
    description: text(row.description),
    permissions: permissionsOfRole(db, text(row.code)),
  }
}

function roleOptionsOf(db) {
  return roleRowsOf(db).map((row) => ({
    id: text(row.code),
    code: text(row.code),
    label: text(row.name, text(row.code)),
    name: text(row.name, text(row.code)),
    description: text(row.description),
  }))
}

/** 对外账户：永远不返回 password_hash / password_salt，只告诉调用方是否已设置密码。 */
function publicUserOf(db, row) {
  if (!row) return null
  const roleRow = roleOfCode(db, text(row.role))
  const employeeId = row.employee_id === null || row.employee_id === undefined || row.employee_id === ''
    ? null
    : int(row.employee_id)
  const departmentId = row.department_id === null || row.department_id === undefined || row.department_id === ''
    ? null
    : int(row.department_id)
  return {
    id: int(row.id),
    username: text(row.username),
    display_name: text(row.display_name, text(row.username)),
    role: text(row.role, 'viewer'),
    role_label: roleRow ? text(roleRow.name, text(row.role)) : text(row.role),
    department_id: departmentId,
    department_name: text(row.department_name),
    employee_id: employeeId,
    employee_code: text(row.employee_code),
    employee_name: text(row.employee_name),
    email: text(row.email),
    mobile: text(row.mobile),
    status: text(row.status, 'active'),
    last_login: text(row.last_login),
    created_at: text(row.created_at),
    has_password: Boolean(text(row.password_hash)),
  }
}

export function userDetailOf(db, idInput) {
  const id = int(idInput)
  if (!id) return null
  const row = get(db, `SELECT u.*, d.name AS department_name, e.code AS employee_code, e.name AS employee_name
    FROM users u
    LEFT JOIN departments d ON d.id = u.department_id
    LEFT JOIN employees e ON e.id = u.employee_id
    WHERE u.id = ?`, [id])
  return publicUserOf(db, row)
}

function systemUserOf(store) {
  const user = store.currentUser()
  return {
    ...user,
    role_label: roleNameOf(store.requireDb(), user.role),
    department_name: '',
    employee_code: '',
    employee_name: '',
  }
}

/** bootstrap 与 /auth/me 共用的身份快照：当前操作员、角色、权限、角色下拉与登录标记。 */
export function authPayloadOf(store) {
  const db = store.requireDb()
  const storedId = currentUserIdOf(store)
  const detail = storedId ? userDetailOf(db, storedId) : null
  const authenticated = Boolean(detail && detail.status === 'active')
  const user = authenticated ? detail : systemUserOf(store)
  return {
    user,
    currentUser: user,
    currentRole: user.role,
    role: roleApiOf(db, user.role),
    permissions: permissionsOfRole(db, user.role),
    roles: roleOptionsOf(db),
    authenticated,
  }
}

export function roleMatrixOf(store, permissions) {
  const db = store.requireDb()
  const labels = new Map()
  for (const item of Array.isArray(permissions) ? permissions : []) labels.set(text(item.key), text(item.label, text(item.key)))
  const counts = new Map()
  for (const row of all(db, 'SELECT role, COUNT(*) AS n FROM users GROUP BY role')) {
    counts.set(text(row.role), int(row.n))
  }
  return roleRowsOf(db).map((row) => {
    const keys = permissionsOfRole(db, text(row.code))
    return {
      id: int(row.id),
      code: text(row.code),
      name: text(row.name, text(row.code)),
      description: text(row.description),
      builtin: Boolean(int(row.builtin)),
      permission_keys: keys,
      permissions: keys.map((key) => ({ key, label: labels.get(key) || key })),
      user_count: counts.get(text(row.code)) || 0,
    }
  })
}

function roleDefinitionsOf(roles, permissions) {
  const list = Array.isArray(roles) ? roles : []
  const matrix = Array.isArray(permissions) ? permissions : []
  return list
    .filter((item) => item && text(item.id))
    .map((item) => {
      const code = text(item.id)
      return {
        code,
        name: text(item.label, code),
        description: text(item.description),
        permissions: matrix.filter((permission) => Array.isArray(permission.roles) && permission.roles.includes(code)).map((permission) => text(permission.key)),
      }
    })
}

function syncRoles(db, roles, permissions) {
  let count = 0
  for (const item of roleDefinitionsOf(roles, permissions)) {
    run(db, `INSERT INTO roles (code, name, description, permissions_json, builtin, created_at)
      VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT(code) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        permissions_json = excluded.permissions_json,
        builtin = 1`, [
      item.code, item.name, item.description, JSON.stringify(item.permissions), nowStamp(),
    ])
    count += 1
  }
  return count
}

/** 旧账套没有密码的账号补演示密码；只补空值，不覆盖管理员已设置的密码。 */
export function ensureDefaultPasswords(db) {
  const rows = all(db, "SELECT id FROM users WHERE password_hash IS NULL OR password_hash = ''")
  let count = 0
  for (const row of rows) {
    const { hash, salt } = hashPassword(DEMO_PASSWORD)
    run(db, 'UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, int(row.id)])
    count += 1
  }
  return count
}

/** 演示数据里的用户与员工同名（张慧 / 王敏 / 刘洋），打开账套时补齐双向关联，旧账套同样适用。 */
export function linkDemoEmployees(db) {
  const rows = all(db, "SELECT id, display_name FROM users WHERE (employee_id IS NULL OR employee_id = '') AND display_name <> ''")
  let count = 0
  for (const row of rows) {
    const employee = get(db, 'SELECT id, name FROM employees WHERE name = ? AND (user_id IS NULL OR user_id = 0) ORDER BY id LIMIT 1', [text(row.display_name)])
    if (!employee) continue
    run(db, 'UPDATE users SET employee_id = ? WHERE id = ?', [int(employee.id), int(row.id)])
    run(db, 'UPDATE employees SET user_id = ? WHERE id = ?', [int(row.id), int(employee.id)])
    count += 1
  }
  return count
}

/** 新组织账套没有用户时创建管理员账号，否则该组织无法登录；已有用户的账套不动。 */
function ensureAdminAccount(db) {
  const row = get(db, 'SELECT COUNT(*) AS n FROM users')
  if (row && int(row.n) > 0) return false
  const { hash, salt } = hashPassword(DEMO_PASSWORD)
  run(db, `INSERT INTO users (username, display_name, role, department_id, status, created_at, password_hash, password_salt)
    VALUES (?, ?, ?, NULL, 'active', ?, ?, ?)`, ['admin', '系统管理员', 'admin', nowStamp(), hash, salt])
  return true
}

/** 打开账套时的幂等初始化：角色种子、旧账号演示密码、演示关联与新账套管理员。 */
export function ensureAuthSeed(db, options = {}) {
  const roles = syncRoles(db, options.roles, options.permissions)
  const passwords = ensureDefaultPasswords(db)
  const linked = linkDemoEmployees(db)
  const admin = ensureAdminAccount(db)
  return { roles, passwords, linked, admin }
}

export function loginMetaOf(store) {
  const db = store.requireDb()
  let organizations = { currentId: 0, organizations: [] }
  try { organizations = store.organizationSummary() } catch { organizations = { currentId: 0, organizations: [] } }
  const current = organizations.organizations.find((item) => String(item.id) === String(organizations.currentId)) || null
  const firstUser = get(db, "SELECT username FROM users WHERE status = 'active' ORDER BY id LIMIT 1")
  const config = store.config && typeof store.config === 'object' ? store.config : {}
  const configured = text(config.loginInitialAccount)
  const initialRow = configured
    ? get(db, "SELECT username FROM users WHERE username = ? AND status = 'active'", [configured])
    : null
  return {
    currentId: organizations.currentId,
    organization: current,
    organizations: organizations.organizations,
    initialUsername: initialRow ? text(initialRow.username) : (firstUser ? text(firstUser.username) : ''),
    loginOrgName: text(config.loginOrgName),
    passwordMinLength: PASSWORD_MIN_LENGTH,
  }
}

export function loginOf(store, payload) {
  const db = store.requireDb()
  const body = payload && typeof payload === 'object' ? payload : {}
  const username = text(body.username)
  const password = text(body.password)
  if (!username) throw new Error('请输入登录账号。')
  if (!password) throw new Error('请输入登录密码。')
  let row = get(db, 'SELECT * FROM users WHERE username = ?', [username])
  if (!row) throw new Error('账号或密码不正确。')
  // 旧账套首次登录前可能还没补密码，这里兜底补一次，保证演示账号可以直接登录
  if (!text(row.password_hash)) {
    ensureDefaultPasswords(db)
    row = get(db, 'SELECT * FROM users WHERE username = ?', [username])
  }
  if (text(row.status, 'active') !== 'active') throw new Error('账号已停用，请联系系统管理员。')
  if (!verifyPassword(password, row.password_hash, row.password_salt)) throw new Error('账号或密码不正确。')
  const id = int(row.id)
  run(db, 'UPDATE users SET last_login = ? WHERE id = ?', [nowStamp(), id])
  store.setCurrentUser(id)
  const user = userDetailOf(db, id)
  const token = randomToken()
  store.audit('auth.login', 'user', String(id), JSON.stringify({
    username: user.username,
    role: user.role,
    token: token.slice(0, 8) + '…',
  }))
  return {
    authenticated: true,
    user,
    role: roleApiOf(db, user.role),
    permissions: permissionsOfRole(db, user.role),
    token,
    organization: organizationOf(store),
  }
}

export function logoutOf(store, payload) {
  const body = payload && typeof payload === 'object' ? payload : {}
  const user = store.currentUser()
  const id = int(user.id)
  store.audit('auth.logout', 'user', String(id), JSON.stringify({
    username: user.username,
    role: user.role,
    token: text(body.token).slice(0, 8),
  }))
  store.setCurrentUser(0)
  return { loggedOut: true, previousUser: id ? { id, username: user.username } : null }
}

export function meOf(store) {
  const db = store.requireDb()
  const storedId = currentUserIdOf(store)
  const user = storedId ? userDetailOf(db, storedId) : null
  const authenticated = Boolean(user && user.status === 'active')
  const detail = authenticated ? user : null
  return {
    authenticated,
    user: detail,
    currentUser: detail,
    currentRole: detail ? detail.role : '',
    role: detail ? roleApiOf(db, detail.role) : null,
    permissions: detail ? permissionsOfRole(db, detail.role) : [],
    employee: detail && detail.employee_id
      ? { id: detail.employee_id, code: detail.employee_code, name: detail.employee_name }
      : null,
    department: detail && detail.department_id
      ? { id: detail.department_id, name: detail.department_name }
      : null,
    organization: organizationOf(store),
    roles: roleOptionsOf(db),
  }
}

export function changePasswordOf(store, payload) {
  const db = store.requireDb()
  const body = payload && typeof payload === 'object' ? payload : {}
  const id = currentUserIdOf(store)
  if (!id) throw new Error('当前为系统内置身份，无法修改密码；请先登录账号。')
  const row = get(db, 'SELECT * FROM users WHERE id = ?', [id])
  if (!row) throw new Error('当前登录账户不存在。')
  const oldPassword = text(body.oldPassword || body.old_password)
  const newPassword = text(body.newPassword || body.new_password)
  if (!oldPassword) throw new Error('请输入原密码。')
  if (!newPassword) throw new Error('请输入新密码。')
  if (newPassword.length < PASSWORD_MIN_LENGTH) throw new Error('新密码至少 ' + PASSWORD_MIN_LENGTH + ' 位。')
  if (!verifyPassword(oldPassword, row.password_hash, row.password_salt)) throw new Error('原密码不正确。')
  if (oldPassword === newPassword) throw new Error('新密码不能与原密码相同。')
  const { hash, salt } = hashPassword(newPassword)
  run(db, 'UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, id])
  store.audit('auth.password.change', 'user', String(id), JSON.stringify({ username: text(row.username) }))
  return { changed: true }
}

function filterAccountRows(db, query = {}) {
  const q = text(query.q)
  const status = text(query.status)
  const clauses = []
  const params = []
  if (q) {
    clauses.push('(u.username LIKE ? OR u.display_name LIKE ? OR u.role LIKE ? OR d.name LIKE ? OR e.name LIKE ?)')
    const like = '%' + q + '%'
    params.push(like, like, like, like, like)
  }
  if (status) {
    clauses.push('u.status = ?')
    params.push(status)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  return all(db, `SELECT u.*, d.name AS department_name, e.code AS employee_code, e.name AS employee_name
    FROM users u
    LEFT JOIN departments d ON d.id = u.department_id
    LEFT JOIN employees e ON e.id = u.employee_id` + where + ' ORDER BY u.id', params)
}

export function listAccountsOf(store, query = {}) {
  const db = store.requireDb()
  const currentId = currentUserIdOf(store)
  const rows = filterAccountRows(db, query).map((row) => ({ ...publicUserOf(db, row), current: int(row.id) === currentId }))
  return {
    rows,
    total: rows.length,
    summary: {
      total: rows.length,
      active: rows.filter((row) => row.status === 'active').length,
      inactive: rows.filter((row) => row.status !== 'active').length,
      linked: rows.filter((row) => row.employee_id).length,
    },
  }
}

function otherEnabledAdminExists(db, excludeId) {
  const row = get(db, "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active' AND id <> ?", [int(excludeId)])
  return Boolean(row && int(row.n) > 0)
}

function ensureEmployeeOf(db, employeeIdInput, userId) {
  const employeeId = int(employeeIdInput)
  const employee = get(db, 'SELECT id, code, name, user_id FROM employees WHERE id = ?', [employeeId])
  if (!employee) throw new Error('员工不存在：' + employeeIdInput)
  const conflict = get(db, 'SELECT id, username FROM users WHERE employee_id = ? AND id <> ?', [employeeId, int(userId)])
  if (conflict) throw new Error('员工「' + text(employee.name) + '」已关联账户「' + text(conflict.username) + '」，一人只能有一个账户。')
  if (employee.user_id && int(employee.user_id) !== int(userId)) {
    throw new Error('员工「' + text(employee.name) + '」已关联其他账户，请先解除原关联。')
  }
  return employee
}

export function saveAccountOf(store, payload) {
  const db = store.requireDb()
  const body = payload && typeof payload === 'object' ? payload : {}
  const id = int(body.id)
  const existing = id ? get(db, 'SELECT * FROM users WHERE id = ?', [id]) : null
  if (id && !existing) throw new Error('账户不存在：' + body.id)
  const username = text(body.username, existing ? text(existing.username) : '')
  if (!username) throw new Error('请填写登录账号。')
  if (!USERNAME_PATTERN.test(username)) throw new Error('登录账号只能包含字母、数字、下划线、点或短横线，长度 2-32 位。')
  const duplicate = get(db, 'SELECT id FROM users WHERE username = ? AND id <> ?', [username, id || 0])
  if (duplicate) throw new Error('登录账号已存在：' + username)
  const displayName = text(body.display_name, existing ? text(existing.display_name) : '')
  if (!displayName) throw new Error('请填写姓名。')
  const roleCode = text(body.role, existing ? text(existing.role) : 'viewer')
  if (!roleOfCode(db, roleCode)) throw new Error('角色不存在：' + roleCode)
  const departmentId = body.department_id === undefined
    ? (existing && existing.department_id !== null && existing.department_id !== undefined ? int(existing.department_id) : null)
    : (text(body.department_id) ? int(body.department_id) : null)
  if (departmentId && !get(db, 'SELECT id FROM departments WHERE id = ?', [departmentId])) {
    throw new Error('部门不存在：' + departmentId)
  }
  const employeeId = body.employee_id === undefined
    ? (existing && existing.employee_id !== null && existing.employee_id !== undefined ? int(existing.employee_id) : null)
    : (text(body.employee_id) ? int(body.employee_id) : null)
  if (employeeId) ensureEmployeeOf(db, employeeId, id || 0)
  const status = text(body.status, existing ? text(existing.status, 'active') : 'active') === 'inactive' ? 'inactive' : 'active'
  const email = body.email === undefined ? (existing ? text(existing.email) : '') : text(body.email)
  const mobile = body.mobile === undefined ? (existing ? text(existing.mobile) : '') : text(body.mobile)
  const password = text(body.password)
  if (password && password.length < PASSWORD_MIN_LENGTH) throw new Error('密码至少 ' + PASSWORD_MIN_LENGTH + ' 位。')
  const selfId = currentUserIdOf(store)
  if (id && id === selfId && status !== 'active') throw new Error('不能停用当前登录账户。')
  if (id && existing.role === 'admin' && (status !== 'active' || roleCode !== 'admin') && !otherEnabledAdminExists(db, id)) {
    throw new Error('至少保留一个启用的系统管理员账户。')
  }
  let savedId = id
  transaction(db, () => {
    if (existing) {
      run(db, `UPDATE users SET username = ?, display_name = ?, role = ?, department_id = ?, employee_id = ?,
          email = ?, mobile = ?, status = ? WHERE id = ?`, [
        username, displayName, roleCode, departmentId, employeeId, email, mobile, status, id,
      ])
      if (existing.employee_id !== null && existing.employee_id !== undefined && int(existing.employee_id) !== int(employeeId)) {
        run(db, 'UPDATE employees SET user_id = NULL WHERE id = ?', [int(existing.employee_id)])
      }
    } else {
      const { hash, salt } = hashPassword(password || DEMO_PASSWORD)
      const result = run(db, `INSERT INTO users (username, display_name, role, department_id, employee_id, email, mobile, status, created_at, password_hash, password_salt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        username, displayName, roleCode, departmentId, employeeId, email, mobile, status, nowStamp(), hash, salt,
      ])
      savedId = int(result.lastInsertRowid)
    }
    if (password && existing) {
      const { hash, salt } = hashPassword(password)
      run(db, 'UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, savedId])
    }
    if (employeeId) run(db, 'UPDATE employees SET user_id = ? WHERE id = ?', [savedId, employeeId])
  })
  store.audit(existing ? 'user.update' : 'user.create', 'user', String(savedId), JSON.stringify({
    username, role: roleCode, status, employee_id: employeeId,
  }))
  return { user: userDetailOf(db, savedId) }
}

export function resetPasswordOf(store, idInput, payload) {
  const db = store.requireDb()
  const id = int(idInput)
  const existing = get(db, 'SELECT * FROM users WHERE id = ?', [id])
  if (!existing) throw new Error('账户不存在：' + idInput)
  const body = payload && typeof payload === 'object' ? payload : {}
  const requested = text(body.password)
  if (requested && requested.length < PASSWORD_MIN_LENGTH) throw new Error('密码至少 ' + PASSWORD_MIN_LENGTH + ' 位。')
  const password = requested || DEMO_PASSWORD
  const { hash, salt } = hashPassword(password)
  run(db, 'UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, id])
  store.audit('user.reset_password', 'user', String(id), JSON.stringify({
    username: text(existing.username), usedDefault: !requested,
  }))
  return { reset: true, usedDefault: !requested, user: userDetailOf(db, id) }
}

export function deleteAccountOf(store, idInput) {
  const db = store.requireDb()
  const id = int(idInput)
  const existing = get(db, 'SELECT * FROM users WHERE id = ?', [id])
  if (!existing) throw new Error('账户不存在：' + idInput)
  if (id === currentUserIdOf(store)) throw new Error('不能删除当前登录账户。')
  if (text(existing.role) === 'admin' && text(existing.status, 'active') === 'active' && !otherEnabledAdminExists(db, id)) {
    throw new Error('至少保留一个启用的系统管理员账户。')
  }
  transaction(db, () => {
    if (existing.employee_id !== null && existing.employee_id !== undefined) {
      run(db, 'UPDATE employees SET user_id = NULL WHERE id = ?', [int(existing.employee_id)])
    }
    run(db, 'UPDATE employees SET user_id = NULL WHERE user_id = ?', [id])
    run(db, 'DELETE FROM users WHERE id = ?', [id])
  })
  store.audit('user.delete', 'user', String(id), JSON.stringify({ username: text(existing.username) }))
  return { deleted: true, id }
}

/** 员工 ↔ 账户映射：accounts 行给员工页显示关联账户，users 给表单下拉与「一人一账户」过滤。 */
export function employeeAccountsOf(store) {
  const db = store.requireDb()
  const roles = roleMapOf(db)
  const rows = all(db, `SELECT e.id AS employee_id, e.code AS employee_code, e.name AS employee_name,
      e.department_id, d.name AS department_name,
      u.id AS user_id, u.username, u.display_name, u.role, u.status AS account_status
    FROM employees e
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN users u ON u.employee_id = e.id
    ORDER BY e.code`).map((row) => {
    const roleRow = roles.get(text(row.role))
    return {
      employee_id: int(row.employee_id),
      employee_code: text(row.employee_code),
      employee_name: text(row.employee_name),
      department_id: row.department_id === null || row.department_id === undefined ? null : int(row.department_id),
      department_name: text(row.department_name),
      user_id: row.user_id === null || row.user_id === undefined ? null : int(row.user_id),
      username: text(row.username),
      display_name: text(row.display_name),
      role: text(row.role),
      role_label: roleRow ? text(roleRow.name, text(row.role)) : text(row.role),
      account_status: text(row.account_status),
    }
  })
  const users = all(db, 'SELECT id, username, display_name, role, status, employee_id FROM users ORDER BY id').map((row) => {
    const roleRow = roles.get(text(row.role))
    return {
      id: int(row.id),
      username: text(row.username),
      display_name: text(row.display_name),
      role: text(row.role),
      role_label: roleRow ? text(roleRow.name, text(row.role)) : text(row.role),
      status: text(row.status),
      employee_id: row.employee_id === null || row.employee_id === undefined ? null : int(row.employee_id),
    }
  })
  return { rows, users }
}

export function linkEmployeeAccountOf(store, payload) {
  const db = store.requireDb()
  const body = payload && typeof payload === 'object' ? payload : {}
  const employeeId = int(body.employee_id)
  const userId = int(body.user_id)
  if (!employeeId) throw new Error('请选择员工。')
  if (!userId) throw new Error('请选择要关联的账户。')
  const employee = ensureEmployeeOf(db, employeeId, userId)
  const user = get(db, 'SELECT * FROM users WHERE id = ?', [userId])
  if (!user) throw new Error('账户不存在：' + body.user_id)
  if (user.employee_id !== null && user.employee_id !== undefined && int(user.employee_id) !== employeeId) {
    const other = get(db, 'SELECT code, name FROM employees WHERE id = ?', [int(user.employee_id)])
    throw new Error('账户「' + text(user.username) + '」已关联员工「' + (other ? text(other.name) : int(user.employee_id)) + '」，请先解除原关联。')
  }
  transaction(db, () => {
    run(db, 'UPDATE users SET employee_id = ? WHERE id = ?', [employeeId, userId])
    run(db, 'UPDATE employees SET user_id = ? WHERE id = ?', [userId, employeeId])
  })
  store.audit('user.employee.link', 'user', String(userId), JSON.stringify({
    employee_id: employeeId, employee_name: text(employee.name), username: text(user.username),
  }))
  return { employee_id: employeeId, user_id: userId, user: userDetailOf(db, userId) }
}

export function unlinkEmployeeAccountOf(store, employeeIdInput) {
  const db = store.requireDb()
  const employeeId = int(employeeIdInput)
  if (!employeeId) throw new Error('请选择员工。')
  const user = get(db, 'SELECT id, username FROM users WHERE employee_id = ?', [employeeId])
  transaction(db, () => {
    run(db, 'UPDATE users SET employee_id = NULL WHERE employee_id = ?', [employeeId])
    run(db, 'UPDATE employees SET user_id = NULL WHERE id = ?', [employeeId])
  })
  if (user) {
    store.audit('user.employee.unlink', 'user', String(int(user.id)), JSON.stringify({
      employee_id: employeeId, username: text(user.username),
    }))
  }
  return { changed: Boolean(user), employee_id: employeeId }
}

/** 兼容旧客户端的活跃操作员列表；新客户端登录页与账户页使用 /auth/login-meta 与 /auth/accounts。 */
export function legacyActiveUsersOf(store) {
  const db = store.requireDb()
  const currentId = currentUserIdOf(store)
  const users = all(db, `SELECT u.*, d.name AS department_name, e.code AS employee_code, e.name AS employee_name
    FROM users u
    LEFT JOIN departments d ON d.id = u.department_id
    LEFT JOIN employees e ON e.id = u.employee_id
    WHERE u.status = 'active'
    ORDER BY u.id`).map((row) => ({ ...publicUserOf(db, row), current: int(row.id) === currentId }))
  return { users, currentId }
}
