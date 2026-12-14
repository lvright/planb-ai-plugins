/**
 * 基础目录种子：计量单位与编码规则。
 *
 * 每次打开账套时幂等补齐：单位表为空才写入标准单位，编码规则只补缺失实体，
 * 不覆盖用户维护过的规则。
 */
import { countOf, run, text } from '../services/common.js'
import { ensureRuleRows } from '../services/code-rules.js'

const UNITS = [
  ['GE', '个', '个', '数量', 1, 1, ''],
  ['JIAN', '件', '件', '数量', 1, 0, ''],
  ['TAO', '套', '套', '数量', 1, 0, ''],
  ['PCS', 'pcs', 'pcs', '数量', 1, 0, '按客户图纸计数的通用件'],
  ['SET', 'set', 'set', '数量', 1, 0, '成套设备或组件'],
  ['KG', '千克', 'kg', '重量', 1, 1, '基本重量单位'],
  ['G', '克', 'g', '重量', 0.001, 0, ''],
  ['T', '吨', 't', '重量', 1000, 0, ''],
  ['M', '米', 'm', '长度', 1, 1, '基本长度单位'],
  ['CM', '厘米', 'cm', '长度', 0.01, 0, ''],
  ['MM', '毫米', 'mm', '长度', 0.001, 0, ''],
  ['M2', '平方米', 'm²', '面积', 1, 1, ''],
  ['L', '升', 'L', '体积', 1, 1, ''],
  ['ML', '毫升', 'mL', '体积', 0.001, 0, ''],
]

export function ensureCatalogSeed(db) {
  const units = countOf(db, 'SELECT COUNT(*) AS n FROM units')
  if (units === 0) {
    for (const item of UNITS) {
      run(db, `INSERT INTO units (code, name, symbol, group_name, rate, is_base, status, remark)
        VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`, item.map((value) => (typeof value === 'string' ? text(value) : value)))
    }
  }
  ensureRuleRows(db)
}
