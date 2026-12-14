/**
 * 组织注册表：多组织账套的控制库。
 *
 * 控制库与业务账套分离，放在数据根目录的 organizations.sqlite；每个组织记录自己的
 * 账套文件路径与公司信息，当前组织 id 存在控制库 app_meta。业务账套本身是独立 SQLite
 * 文件，因此切换组织后列表、报表、备份都在当前账套内生效，默认组织沿用升级前的账套。
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import {
  all, get, int, nowStamp, run, text,
} from '../services/common.js'

const REGISTRY_FILE = 'organizations.sqlite'

const REGISTRY_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
CREATE TABLE IF NOT EXISTS organizations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  short_name TEXT NOT NULL DEFAULT '',
  parent_id INTEGER,
  base_currency TEXT NOT NULL DEFAULT 'CNY',
  status TEXT NOT NULL DEFAULT 'active',
  db_file TEXT NOT NULL DEFAULT '',
  company_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
`

function parseCompany(value) {
  try {
    const parsed = JSON.parse(String(value || '{}'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function toModel(row) {
  if (!row) return null
  return {
    id: Number(row.id),
    code: text(row.code),
    name: text(row.name),
    short_name: text(row.short_name),
    parent_id: row.parent_id === null || row.parent_id === undefined ? null : Number(row.parent_id),
    base_currency: text(row.base_currency, 'CNY'),
    status: text(row.status, 'active'),
    db_file: text(row.db_file),
    company: parseCompany(row.company_json),
    created_at: text(row.created_at),
    updated_at: text(row.updated_at),
  }
}

export class OrganizationRegistry {
  constructor(options = {}) {
    this.root = text(options.root)
    this.logger = options.logger || { info: () => undefined, warn: () => undefined, error: () => undefined }
    this.file = path.join(this.root, REGISTRY_FILE)
    this.db = null
  }

  isOpen() {
    return Boolean(this.db)
  }

  open() {
    if (this.db) return this
    fs.mkdirSync(this.root, { recursive: true })
    const db = new DatabaseSync(this.file)
    try {
      db.exec('PRAGMA journal_mode = WAL')
      db.exec('PRAGMA synchronous = NORMAL')
      db.exec('PRAGMA busy_timeout = 5000')
      db.exec(REGISTRY_SCHEMA_SQL)
    } catch (error) {
      try { db.close() } catch { /* 打开失败时关闭句柄，保留原始错误 */ }
      throw error
    }
    this.db = db
    return this
  }

  close() {
    if (!this.db) return
    try { this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)') } catch { /* 检查点失败不阻塞关闭 */ }
    try { this.db.close() } catch { /* 关闭失败不阻塞退出 */ }
    this.db = null
  }

  requireDb() {
    if (!this.db) throw new Error('组织注册表尚未打开。')
    return this.db
  }

  list() {
    return all(this.requireDb(), 'SELECT * FROM organizations ORDER BY id').map(toModel)
  }

  get(id) {
    const row = get(this.requireDb(), 'SELECT * FROM organizations WHERE id = ?', [int(id)])
    return toModel(row)
  }

  findByCode(code) {
    const row = get(this.requireDb(), 'SELECT * FROM organizations WHERE code = ?', [text(code)])
    return toModel(row)
  }

  currentId() {
    const row = get(this.requireDb(), "SELECT value FROM app_meta WHERE key = 'current_org_id'")
    return row ? int(row.value) : 0
  }

  setCurrentId(id) {
    run(this.requireDb(), "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('current_org_id', ?)", [String(int(id))])
    return int(id)
  }

  insert(record = {}) {
    const db = this.requireDb()
    const result = run(db, `INSERT INTO organizations (code, name, short_name, parent_id, base_currency, status, db_file, company_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      text(record.code), text(record.name), text(record.short_name),
      record.parent_id === null || record.parent_id === undefined || record.parent_id === '' ? null : int(record.parent_id),
      text(record.base_currency, 'CNY'), text(record.status, 'active'), text(record.db_file),
      JSON.stringify(record.company && typeof record.company === 'object' ? record.company : {}),
      nowStamp(), nowStamp(),
    ])
    return this.get(result.lastInsertRowid)
  }

  update(id, patch = {}) {
    const current = this.get(id)
    if (!current) throw new Error('组织不存在：' + id)
    const next = {
      ...current,
      ...patch,
      company: patch.company && typeof patch.company === 'object' ? patch.company : current.company,
    }
    run(this.requireDb(), `UPDATE organizations SET code = ?, name = ?, short_name = ?, parent_id = ?, base_currency = ?,
        status = ?, db_file = ?, company_json = ?, updated_at = ? WHERE id = ?`, [
      text(next.code), text(next.name), text(next.short_name),
      next.parent_id === null || next.parent_id === undefined || next.parent_id === '' ? null : int(next.parent_id),
      text(next.base_currency, 'CNY'), text(next.status, 'active'), text(next.db_file),
      JSON.stringify(next.company || {}), nowStamp(), int(id),
    ])
    return this.get(id)
  }

  remove(id) {
    run(this.requireDb(), 'DELETE FROM organizations WHERE id = ?', [int(id)])
    return true
  }
}
