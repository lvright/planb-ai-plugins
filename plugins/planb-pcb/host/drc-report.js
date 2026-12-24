// 读取 KiCad 10 的 DRC JSON，把 violations / unconnected_items 映射成统一检查项。
import fs from 'node:fs'
import path from 'node:path'

export const KICAD_DRC_TYPE_LABELS = {
  shorting_items: '异网短路',
  solder_mask_bridge: '阻焊开窗桥连',
  clearance: '间距不足',
  hole_clearance: '孔与铜间距不足',
  hole_to_hole: '孔到孔间距不足',
  text_height: '丝印文字高度不足',
  silk_overlap: '丝印重叠',
  silk_edge_clearance: '丝印到板边不足',
  lib_footprint_issues: '封装库缺失',
  annular_width: '孔环不足',
  track_width: '线宽不足',
  via_diameter: '过孔直径不足',
  copper_edge_clearance: '铜到板边不足',
  unconnected_items: '未连接',
  schematic_parity: '原理图与 PCB 不一致',
}

export function parseKiCadDrcReport(text) {
  let report
  try { report = JSON.parse(text) } catch { throw new Error('KiCad DRC 报告不是有效的 JSON。') }
  if (!report || !Array.isArray(report.violations) || !Array.isArray(report.unconnected_items)) {
    throw new Error('不是 KiCad DRC JSON：缺少 violations 或 unconnected_items。')
  }
  return report
}

export function readKiCadDrcReport(filePath) {
  const stat = fs.lstatSync(filePath, { throwIfNoEntry: false })
  if (!stat?.isFile() || stat.size > 32 * 1024 * 1024) throw new Error('KiCad DRC 报告不存在或超过 32 MB。')
  return parseKiCadDrcReport(fs.readFileSync(filePath, 'utf8'))
}

function refsOf(issue) {
  const refs = []
  for (const item of issue.items || []) {
    const text = [item?.description, item?.name].filter(Boolean).join(' ')
    for (const match of text.matchAll(/(?:^|[^A-Za-z0-9_])([A-Z]{1,4}\d{1,4})(?![A-Za-z0-9_])/g)) {
      if (!refs.includes(match[1])) refs.push(match[1])
      if (refs.length >= 12) return refs
    }
  }
  return refs
}

function issueLocation(issue) {
  const pos = issue.items?.find((item) => item?.pos)?.pos
  if (!pos || !Number.isFinite(Number(pos.x)) || !Number.isFinite(Number(pos.y))) return undefined
  return { x: Number(pos.x), y: Number(pos.y), layer: 'KiCad DRC', net: '' }
}

function issueDetail(issue) {
  const parts = [String(issue.description || 'KiCad DRC 违规')]
  const items = (issue.items || []).map((item) => String(item?.description || '')).filter(Boolean)
  if (items.length) parts.push(items.join('；'))
  return parts.join(' · ').slice(0, 1200)
}

export function drcCheckItems(report, { boardFile } = {}) {
  if (boardFile && report.source && path.basename(String(report.source)) !== path.basename(boardFile)) {
    throw new Error('KiCad DRC 报告对应的是 ' + path.basename(String(report.source)) + '，不是当前板 ' + path.basename(boardFile) + '。请重新对当前板运行 DRC。')
  }
  const items = []
  for (const [index, issue] of (report.violations || []).entries()) {
    const type = String(issue?.type || 'drc')
    const severity = String(issue?.severity || 'error')
    const level = severity === 'error' ? 'error' : severity === 'warning' ? 'warn' : 'info'
    items.push({
      id: 'kicad-drc-' + type + '-' + index,
      rule: 'kicad-drc:' + type,
      title: 'KiCad DRC · ' + (KICAD_DRC_TYPE_LABELS[type] || type),
      detail: issueDetail(issue),
      refs: refsOf(issue),
      level,
      location: issueLocation(issue),
      source: 'kicad-drc',
    })
  }
  for (const issue of report.unconnected_items || []) {
    items.push({
      id: 'kicad-drc-unconnected-' + items.length,
      rule: 'kicad-drc:unconnected_items',
      title: 'KiCad DRC · 未连接',
      detail: issueDetail(issue),
      refs: refsOf(issue),
      level: 'error',
      location: issueLocation(issue),
      source: 'kicad-drc',
    })
  }
  for (const issue of report.schematic_parity || []) {
    items.push({
      id: 'kicad-drc-parity-' + items.length,
      rule: 'kicad-drc:schematic_parity',
      title: 'KiCad DRC · 原理图与 PCB 不一致',
      detail: issueDetail(issue),
      refs: refsOf(issue),
      level: issue?.severity === 'warning' ? 'warn' : 'error',
      location: issueLocation(issue),
      source: 'kicad-drc',
    })
  }
  return items
}

export function drcSummary(report) {
  const byType = {}
  let errors = 0
  let warnings = 0
  for (const issue of report.violations || []) {
    const type = String(issue?.type || 'drc')
    byType[type] = (byType[type] || 0) + 1
    if (issue?.severity === 'error') errors++
    else if (issue?.severity === 'warning') warnings++
  }
  return {
    source: report.source ? path.basename(String(report.source)) : '',
    kicadVersion: report.kicad_version || '',
    date: report.date || '',
    violations: (report.violations || []).length,
    errors,
    warnings,
    unconnected: (report.unconnected_items || []).length,
    parity: (report.schematic_parity || []).length,
    byType,
  }
}

export function mergeKiCadDrc(model, report) {
  const boardFile = model?.project?.boardFile
  const items = drcCheckItems(report, { boardFile })
  const checks = model.checks || (model.checks = { items: [], summary: { error: 0, warn: 0, info: 0 } })
  const existing = new Set((checks.items || []).map((item) => item.id).filter(Boolean))
  const fresh = items.filter((item) => !existing.has(item.id))
  checks.items = [...(checks.items || []), ...fresh]
  const summary = { error: 0, warn: 0, info: 0 }
  for (const item of checks.items) summary[item.level === 'error' ? 'error' : item.level === 'warn' ? 'warn' : 'info']++
  checks.summary = summary
  checks.drc = { ...drcSummary(report), importedItems: fresh.length }
  return model
}
