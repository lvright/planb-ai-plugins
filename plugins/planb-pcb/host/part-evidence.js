// 选型证据门禁：每个器件必须有嘉立创 LCSC 料号与从 searchParts 拿到的型号/封装/库存证据；
// 可选地用本地器件库确认；footprint 字符串与 LCSC 封装不一致时给出警告（不静默忽略）。
import { getPart } from './parts.js'

function norm(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function footprintMatches(footprint, packageName, type) {
  const fp = norm(footprint)
  const pkg = norm(packageName)
  if (!fp || !pkg) return false
  if (fp === pkg || pkg.includes(fp) || fp.includes(pkg)) return true
  const kind = String(type || '').toLowerCase()
  if (kind === 'pinheader' && /(?:pin|header|254|plugin|排针)/i.test(packageName || '')) return true
  return false
}

export function auditPartEvidence(contract) {
  const errors = []
  const warnings = []
  const rows = []
  for (const component of contract.components || []) {
    const name = String(component.name || '')
    const lcscId = String(component.lcscId || '').trim().toUpperCase()
    const evidence = component.lcscEvidence && typeof component.lcscEvidence === 'object' ? component.lcscEvidence : null
    if (!/^C\d+$/.test(lcscId)) {
      errors.push(name + ' 缺少 lcscId（嘉立创/LCSC 料号）')
      rows.push({ name, lcscId: '', status: 'missing' })
      continue
    }
    if (!evidence || String(evidence.lcsc || '').toUpperCase() !== lcscId || !String(evidence.model || '').trim() || !String(evidence.package || '').trim()) {
      errors.push(name + ' 缺少 lcscEvidence（model / package / checkedAt）')
      rows.push({ name, lcscId, status: 'no-evidence' })
      continue
    }
    const local = getPart(lcscId)
    const match = footprintMatches(component.footprint, evidence.package, component.type)
    if (!match) warnings.push(name + ' 的 footprint ' + (component.footprint || '?') + ' 与 LCSC 封装 ' + evidence.package + ' 不是显式一致，需人工确认')
    rows.push({
      name, lcscId, status: local ? 'local' : 'lcsc-evidence', verifiedLocal: Boolean(local), footprint: component.footprint || '',
      model: String(evidence.model), package: String(evidence.package), stock: Number(evidence.stock) || 0,
      unitPrice: evidence.unitPrice === undefined ? null : evidence.unitPrice, checkedAt: String(evidence.checkedAt || ''), footprintMatches: match,
    })
  }
  return { ok: errors.length === 0, errors, warnings, rows }
}

export function partEvidenceMarkdown(audit) {
  const lines = ['## 物料证据（LCSC）', '', '| 位号 | LCSC | 型号 | 封装 | 库存 | 核对 |', '| --- | --- | --- | --- | ---: | --- |']
  for (const row of audit.rows) lines.push('| ' + [row.name, row.lcscId, row.model || '-', row.package || '-', row.stock || '-', row.status === 'missing' ? '缺失' : row.status === 'no-evidence' ? '无证据' : (row.footprintMatches ? '通过' : '封装待确认')].join(' | ') + ' |')
  if (audit.errors.length) lines.push('', '未通过：', ...audit.errors.map((error) => '- ' + error))
  if (audit.warnings.length) lines.push('', '警告：', ...audit.warnings.map((warning) => '- ' + warning))
  return lines.join('\n') + '\n'
}
