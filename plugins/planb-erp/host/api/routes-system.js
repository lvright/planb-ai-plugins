/**
 * 系统路由：启动元数据、公司信息、存储位置、备份恢复、审计与演示数据。
 */
import path from 'node:path'
import { all, get, nowStamp, run, text, today } from '../services/common.js'
import { buildDashboard } from '../services/dashboard.js'
import { authPayloadOf } from '../services/auth.js'
import { DEFAULT_PRINT_SETTINGS, readPrintSettings, savePrintSettings } from '../services/print-settings.js'
import { paginationOf, queryText, requireText } from './helpers.js'

function periodsOf(db) {
  return all(db, 'SELECT * FROM periods ORDER BY year, month').map((row) => {
    const period = String(row.year) + '-' + String(row.month).padStart(2, '0')
    return { ...row, period, label: row.year + ' 年第 ' + row.month + ' 期' }
  })
}

export function buildBootstrap(store) {
  const db = store.requireDb()
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const periods = periodsOf(db)
  const current = company ? company.current_period : ''
  const currentRow = periods.find((item) => item.period === current)
  let organizations = { currentId: 0, organizations: [] }
  try {
    organizations = store.organizationSummary()
  } catch (error) {
    // 组织注册表异常不应阻塞工作台启动，界面按空组织兜底
    store.logger.warn('组织信息读取失败：' + String(error && error.message ? error.message : error))
  }
  return {
    currentId: organizations.currentId,
    currentOrganization: organizations.organizations.find((item) => item.id === organizations.currentId) || null,
    organizations: organizations.organizations,
    version: '1.0.0',
    plugin: 'planb-erp',
    today: today(),
    company,
    printSettings: readPrintSettings(store),
    periods,
    currentPeriod: current,
    currentPeriodStatus: currentRow ? currentRow.status : 'open',
    closedCount: periods.filter((item) => item.status === 'closed').length,
    counts: store.counts(),
    storage: store.info(),
    users: all(db, 'SELECT id, username, display_name, role, status FROM users ORDER BY id'),
    currencies: all(db, 'SELECT * FROM currencies ORDER BY is_base DESC, code'),
    ...authPayloadOf(store),
  }
}

function companyOf(store) {
  return get(store.requireDb(), 'SELECT * FROM company WHERE id = 1')
}

export const routes = [
  ['GET', '/bootstrap', (api) => buildBootstrap(api.store)],
  ['GET', '/assistant/config', (api) => {
    const config = api.store.config && api.store.config.assistant && typeof api.store.config.assistant === 'object' ? api.store.config.assistant : {}
    const user = api.store.currentUser()
    return {
      title: config.assistantTitle || 'AI MOM 智能助手',
      subtitle: '面向当前账套的对话任务',
      preset: config.assistantPreset || 'standard',
      newSessionTitle: config.assistantNewSessionTitle || 'AI MOM 数据任务',
      welcome: config.assistantWelcome || '用自然语言查询 ERP 数据或推进业务。',
      suggestions: String(config.assistantSuggestions || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
      permissionHint: config.assistantPermissionHint || '操作受当前登录角色权限限制。',
      role: user.role,
      user,
      permissions: api.store.permissionsOf(user.role),
    }
  }],
  ['GET', '/dashboard', (api) => buildDashboard(api.store, { period: queryText(api.query, 'period') })],
  ['GET', '/settings', (api) => {
    let organizations = { currentId: 0, organizations: [] }
    try { organizations = api.store.organizationSummary() } catch (error) { api.store.logger.warn('组织信息读取失败：' + String(error)) }
    return {
      company: companyOf(api.store),
      printSettings: readPrintSettings(api.store),
      periods: periodsOf(api.store.requireDb()),
      storage: api.store.info(),
      seededAt: api.store.meta('seeded_at'),
      counts: api.store.counts(),
      config: api.store.config,
      currentId: organizations.currentId,
      organizations: organizations.organizations,
    }
  }],
  ['PUT', '/company', (api) => {
    const db = api.store.requireDb()
    const allowed = ['code', 'name', 'short_name', 'tax_no', 'address', 'phone', 'legal_person', 'industry', 'base_currency', 'start_period', 'current_period', 'fiscal_year', 'invoice_title', 'bank_name', 'bank_account']
    const sets = []
    const params = []
    for (const key of allowed) {
      if (api.body[key] === undefined) continue
      sets.push(key + ' = ?')
      params.push(key === 'fiscal_year' ? Number(api.body[key]) || 2026 : text(api.body[key]))
    }
    if (!sets.length) throw new Error('没有可更新的公司信息字段。')
    sets.push('updated_at = ?')
    params.push(nowStamp())
    run(db, 'UPDATE company SET ' + sets.join(', ') + ' WHERE id = 1', params)
    try { api.store.refreshOrganizationFromCompany() } catch (error) { api.store.logger.warn('组织公司档案同步失败：' + String(error)) }
    api.audit('company.update', 'company', '1', '')
    return { company: companyOf(api.store) }
  }],
  ['GET', '/print-settings', (api) => ({
    settings: readPrintSettings(api.store),
    company: companyOf(api.store),
    defaults: DEFAULT_PRINT_SETTINGS,
  })],
  ['PUT', '/print-settings', (api) => {
    let actor = ''
    try {
      const user = api.store.currentUser()
      actor = user ? (user.display_name || user.username || '') : ''
    } catch (error) {
      actor = ''
    }
    const settings = savePrintSettings(api.store, api.body || {}, actor)
    api.audit('print-settings.update', 'print-settings', '1', JSON.stringify({ show_logo: settings.show_logo, show_company: settings.show_company, has_logo: Boolean(settings.logo) }))
    return { settings }
  }],
  ['GET', '/audit-logs', (api) => {
    const db = api.store.requireDb()
    const { page, pageSize, offset } = paginationOf(api.query, { pageSize: 30 })
    const clauses = []
    const params = []
    const q = queryText(api.query, 'q')
    if (q) {
      clauses.push('(action LIKE ? OR entity LIKE ? OR actor LIKE ? OR detail LIKE ?)')
      params.push('%' + q + '%', '%' + q + '%', '%' + q + '%', '%' + q + '%')
    }
    const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
    const total = get(db, 'SELECT COUNT(*) AS n FROM audit_logs' + where, params)
    const rows = all(db, 'SELECT * FROM audit_logs' + where + ' ORDER BY id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
    return { rows, total: total ? Number(total.n) : 0, page, pageSize }
  }],
  ['GET', '/storage', (api) => ({ storage: api.store.info() })],
  ['PUT', '/storage', async (api) => {
    const body = api.body || {}
    if (body.path !== undefined) {
      const mode = text(body.mode, 'move')
      const result = await api.store.switchDatabase({ path: body.path, mode })
      if (body.backupDir !== undefined || body.autoBackup !== undefined) {
        api.store.saveSettings({
          ...(body.backupDir !== undefined ? { backupDir: path.resolve(text(body.backupDir) || api.store.defaultBackupDir) } : {}),
          ...(body.autoBackup !== undefined ? { autoBackup: body.autoBackup !== false } : {}),
        })
      }
      return { changed: result.changed, storage: api.store.info(), safety: result.safety || '' }
    }
    const patch = {}
    if (body.backupDir !== undefined) {
      const dir = text(body.backupDir)
      patch.backupDir = dir ? path.resolve(dir) : api.store.defaultBackupDir
    }
    if (body.autoBackup !== undefined) patch.autoBackup = body.autoBackup !== false
    if (!Object.keys(patch).length) throw new Error('没有可更新的存储设置。')
    api.store.saveSettings(patch)
    return { storage: api.store.info() }
  }],
  ['POST', '/storage/backup', async (api) => ({ backup: await api.store.backup({ dir: api.body.dir, name: api.body.name }) })],
  ['GET', '/storage/backups', (api) => api.store.listBackups(queryText(api.query, 'dir'))],
  ['POST', '/storage/restore', async (api) => {
    const file = requireText(api.body.file, '请选择要恢复的备份文件。')
    const result = await api.store.restore(file)
    return { restoredFrom: result.restoredFrom, safety: result.safety, storage: result.storage, counts: api.store.counts() }
  }],
  ['POST', '/demo/reset', (api) => {
    if (api.body.confirm !== true) throw new Error('演示数据重置需要二次确认。')
    const info = api.store.resetDemo()
    return { storage: info, counts: api.store.counts() }
  }],
]
