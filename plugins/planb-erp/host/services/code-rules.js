/**
 * 基础资料编码规则：规则读取、示例预览与自动取号。
 *
 * 编码由「前缀 + 日期段 + 分类段 + 序号」组成，段之间用分隔符连接；取号时在事务内
 * 递增规则序号并跳过已存在的编码，保证唯一。会计科目与币别保持手工编码，不参与生成。
 */
import {
  all, get, int, nowStamp, pad, run, text, transaction,
} from './common.js'

const DATE_PATTERNS = ['', 'YYYY', 'YY', 'YYYYMM', 'YYMM', 'YYYYMMDD', 'YYMMDD', 'MMDD']
const SEPARATORS = ['', '-', '_', '.', '/']

/** 参与自动编码的基础资料；科目与币别保持手工编码，不在此列。 */
const DEFAULT_RULES = [
  {
    entity: 'customers', label: '客户', prefix: 'KH', date_pattern: 'YYYYMM', separator: '-',
    seq_length: 4, include_category: 0, category_field: 'category',
  },
  {
    entity: 'suppliers', label: '供应商', prefix: 'GYS', date_pattern: 'YYYYMM', separator: '-',
    seq_length: 4, include_category: 0, category_field: 'category',
  },
  {
    entity: 'materials', label: '物料', prefix: 'WL', date_pattern: 'YYYYMM', separator: '-',
    seq_length: 4, include_category: 1, category_field: 'category',
  },
  {
    entity: 'warehouses', label: '仓库', prefix: 'CK', date_pattern: '', separator: '-',
    seq_length: 3, include_category: 0, category_field: '',
  },
  {
    entity: 'departments', label: '部门', prefix: 'BM', date_pattern: '', separator: '-',
    seq_length: 3, include_category: 0, category_field: '',
  },
  {
    entity: 'employees', label: '员工', prefix: 'YG', date_pattern: '', separator: '-',
    seq_length: 4, include_category: 0, category_field: '',
  },
  {
    entity: 'projects', label: '项目', prefix: 'XM', date_pattern: 'YYYY', separator: '-',
    seq_length: 4, include_category: 0, category_field: '',
  },
  {
    entity: 'bank_accounts', label: '银行账户', prefix: 'YH', date_pattern: '', separator: '-',
    seq_length: 3, include_category: 0, category_field: '',
  },
  {
    entity: 'settlement_methods', label: '结算方式', prefix: 'JS', date_pattern: '', separator: '-',
    seq_length: 3, include_category: 0, category_field: '',
  },
  {
    entity: 'units', label: '计量单位', prefix: 'DW', date_pattern: '', separator: '-',
    seq_length: 4, include_category: 0, category_field: '',
  },
]

/** 常见分类到编码段的固定映射，未命中时退回字母数字或 QT，保证分类段稳定可读。 */
const CATEGORY_SEGMENTS = {
  原材料: 'YL',
  半成品: 'BCP',
  成品: 'CP',
  辅料: 'FL',
  包装物: 'BZ',
  低值易耗品: 'DZ',
  委外加工: 'WW',
  战略客户: 'ZL',
  重点客户: 'ZD',
  成长客户: 'CZ',
  普通客户: 'PT',
  原材料供应商: 'YL',
  电子件供应商: 'DZ',
  线束连接器: 'XS',
  结构件供应商: 'JG',
  物流服务: 'WL',
}

function flagOf(value, fallback = 0) {
  if (value === undefined) return fallback
  if (value === true || value === 1 || value === '1' || value === 'true') return 1
  if (value === false || value === 0 || value === '0' || value === 'false') return 0
  return fallback
}

function defaultRule(entity) {
  const name = text(entity)
  return DEFAULT_RULES.find((item) => item.entity === name) || null
}

function normalizeRule(entity, row) {
  const def = defaultRule(entity) || {
    entity: text(entity), label: text(entity), prefix: '', date_pattern: '', separator: '-',
    seq_length: 4, include_category: 0, category_field: 'category',
  }
  const source = row || {}
  return {
    entity: def.entity,
    label: text(source.label, def.label),
    enabled: source.enabled === undefined ? 1 : (int(source.enabled) ? 1 : 0),
    prefix: text(source.prefix, def.prefix),
    date_pattern: text(source.date_pattern, def.date_pattern),
    separator: source.separator === undefined ? def.separator : text(source.separator),
    seq_length: Math.min(10, Math.max(1, int(source.seq_length, def.seq_length))),
    next_seq: Math.max(1, int(source.next_seq, 1)),
    include_category: source.include_category === undefined ? def.include_category : (int(source.include_category) ? 1 : 0),
    category_field: text(source.category_field, def.category_field),
  }
}

export function managedEntities() {
  return DEFAULT_RULES.map((item) => item.entity)
}

export function isCodeManaged(entity) {
  return Boolean(defaultRule(entity))
}

/** 幂等补齐规则行：只插入缺失实体，不覆盖用户已改过的规则。 */
export function ensureRuleRows(db) {
  for (const def of DEFAULT_RULES) {
    const row = get(db, 'SELECT entity FROM code_rules WHERE entity = ?', [def.entity])
    if (row) continue
    run(db, `INSERT INTO code_rules (entity, label, enabled, prefix, date_pattern, separator, seq_length, next_seq, include_category, category_field, updated_at)
      VALUES (?, ?, 1, ?, ?, ?, ?, 1, ?, ?, ?)`, [
      def.entity, def.label, def.prefix, def.date_pattern, def.separator,
      def.seq_length, def.include_category, def.category_field, nowStamp(),
    ])
  }
}

function datePart(pattern) {
  const source = text(pattern).toUpperCase()
  if (!source) return ''
  const now = new Date()
  const values = {
    YYYY: String(now.getFullYear()),
    YY: String(now.getFullYear()).slice(-2),
    MM: pad(now.getMonth() + 1),
    DD: pad(now.getDate()),
  }
  return source.replace(/YYYY|YY|MM|DD/g, (token) => values[token] || token)
}

function categorySegment(rule, category) {
  if (!int(rule.include_category)) return ''
  const raw = text(category)
  if (!raw) return ''
  const mapped = CATEGORY_SEGMENTS[raw]
  if (mapped) return mapped
  if (/^[A-Za-z0-9]{1,6}$/.test(raw)) return raw.toUpperCase()
  return 'QT'
}

function sampleCategory(entity) {
  return text(entity) === 'materials' ? '原材料' : ''
}

function compose(rule, seq, category) {
  const parts = []
  const prefix = text(rule.prefix)
  if (prefix) parts.push(prefix)
  const date = datePart(rule.date_pattern)
  if (date) parts.push(date)
  const segment = categorySegment(rule, category)
  if (segment) parts.push(segment)
  parts.push(pad(seq, Math.min(10, Math.max(1, int(rule.seq_length, 4)))))
  return parts.join(text(rule.separator))
}

function publicRule(rule) {
  return {
    ...rule,
    sample: compose(rule, rule.next_seq, sampleCategory(rule.entity)),
  }
}

export function listRules(db) {
  const rows = all(db, 'SELECT * FROM code_rules')
  const map = new Map(rows.map((row) => [row.entity, row]))
  return DEFAULT_RULES.map((def) => publicRule(normalizeRule(def.entity, map.get(def.entity) || null)))
}

export function ruleOf(db, entity) {
  const name = text(entity)
  if (!defaultRule(name)) throw new Error('不支持的编码规则实体：' + name)
  const row = get(db, 'SELECT * FROM code_rules WHERE entity = ?', [name])
  return normalizeRule(name, row)
}

export function updateRule(store, entity, payload) {
  const db = store.requireDb()
  const name = text(entity)
  const def = defaultRule(name)
  if (!def) throw new Error('不支持的编码规则实体：' + name)
  ensureRuleRows(db)
  const current = ruleOf(db, name)
  const body = payload && typeof payload === 'object' ? payload : {}
  const next = { ...current }
  if (body.prefix !== undefined) {
    const prefix = text(body.prefix).toUpperCase()
    if (!/^[A-Z0-9]{0,8}$/.test(prefix)) throw new Error('编码前缀只能包含大写字母与数字，最多 8 位。')
    next.prefix = prefix
  }
  if (body.date_pattern !== undefined) {
    const pattern = text(body.date_pattern).toUpperCase()
    if (!DATE_PATTERNS.includes(pattern)) throw new Error('日期段只支持 ' + DATE_PATTERNS.filter(Boolean).join('、') + ' 或留空。')
    next.date_pattern = pattern
  }
  if (body.separator !== undefined) {
    const separator = text(body.separator)
    if (!SEPARATORS.includes(separator)) throw new Error('分隔符只支持 -、_、.、/ 或留空。')
    next.separator = separator
  }
  if (body.seq_length !== undefined) {
    const length = int(body.seq_length, current.seq_length)
    if (length < 1 || length > 10) throw new Error('序号长度应在 1-10 之间。')
    next.seq_length = length
  }
  if (body.next_seq !== undefined) {
    const seq = int(body.next_seq, current.next_seq)
    if (seq < 1) throw new Error('起始序号不能小于 1。')
    next.next_seq = seq
  }
  if (body.enabled !== undefined) next.enabled = flagOf(body.enabled, current.enabled)
  if (body.include_category !== undefined) next.include_category = flagOf(body.include_category, current.include_category)
  if (body.category_field !== undefined) {
    const field = text(body.category_field)
    if (field && !/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(field)) throw new Error('分类字段名不合法。')
    next.category_field = field
  }
  run(db, `UPDATE code_rules SET label = ?, enabled = ?, prefix = ?, date_pattern = ?, separator = ?,
      seq_length = ?, next_seq = ?, include_category = ?, category_field = ?, updated_at = ? WHERE entity = ?`, [
    next.label, next.enabled, next.prefix, next.date_pattern, next.separator,
    next.seq_length, next.next_seq, next.include_category, next.category_field, nowStamp(), name,
  ])
  store.audit('code_rule.update', 'code_rules', name, JSON.stringify({
    prefix: next.prefix, date_pattern: next.date_pattern, separator: next.separator,
    seq_length: next.seq_length, next_seq: next.next_seq, enabled: next.enabled,
    include_category: next.include_category,
  }))
  return publicRule(next)
}

/** 预览编码：可带实体默认规则之外的临时字段覆盖，不消耗序号。 */
export function previewRule(store, payload) {
  const body = payload && typeof payload === 'object' ? payload : {}
  const entity = text(body.entity)
  if (!entity) throw new Error('请选择要预览编码的基础资料实体。')
  const db = store.requireDb()
  const base = ruleOf(db, entity)
  const rule = { ...base }
  for (const key of ['prefix', 'date_pattern', 'separator', 'seq_length', 'next_seq', 'enabled', 'include_category', 'category_field']) {
    if (body[key] === undefined) continue
    if (key === 'next_seq') rule[key] = Math.max(1, int(body[key], rule[key]))
    else if (key === 'seq_length') rule[key] = Math.min(10, Math.max(1, int(body[key], rule[key])))
    else if (key === 'enabled' || key === 'include_category') rule[key] = flagOf(body[key], rule[key])
    else rule[key] = text(body[key], rule[key])
  }
  const category = body.category !== undefined ? text(body.category) : sampleCategory(entity)
  const code = compose(rule, rule.next_seq, category)
  return { entity, code, sample: code, rule: publicRule(rule) }
}

/**
 * 按规则生成下一个编码：事务内取号并核对表内唯一，序号写回规则表。
 * table 由调用方传入（基础资料配置），避免编码服务反向依赖资料配置。
 */
export function nextCode(store, entity, options = {}) {
  const db = store.requireDb()
  const name = text(entity)
  if (!defaultRule(name)) throw new Error('不支持的编码规则实体：' + name)
  ensureRuleRows(db)
  const table = text(options.table)
  const category = text(options.category)
  return transaction(db, () => {
    const rule = ruleOf(db, name)
    if (!rule.enabled) return ''
    let seq = Math.max(1, int(rule.next_seq, 1))
    for (let guard = 0; guard < 5000; guard += 1) {
      const code = compose(rule, seq, category)
      const row = table
        ? get(db, 'SELECT 1 AS n FROM ' + table + ' WHERE code = ?', [code])
        : null
      if (!row) {
        run(db, 'UPDATE code_rules SET next_seq = ?, updated_at = ? WHERE entity = ?', [seq + 1, nowStamp(), name])
        return code
      }
      seq += 1
    }
    throw new Error('编码规则无法生成唯一编码：' + name)
  })
}
