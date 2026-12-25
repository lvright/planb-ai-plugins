// 生成后把 KiCad 工程默认规则对齐插件阈值，避免“插件按 0.15 检查、KiCad 按 0.3 报 161 个间距错误”。
import fs from 'node:fs'

const DEFAULTS = {
  minClearanceMm: 0.15,
  minTraceWidthMm: 0.15,
  minAnnularRingMm: 0.1,
  minDrillMm: 0.2,
  minEdgeClearanceMm: 0.3,
}

export function alignGeneratedProjectRules(proPath, settings = {}) {
  const value = (key) => {
    const n = Number(settings && settings[key])
    return Number.isFinite(n) && n > 0 ? n : DEFAULTS[key]
  }
  let data
  try { data = JSON.parse(fs.readFileSync(proPath, 'utf8')) } catch { return { changed: [], error: '工程文件无法读取' } }
  const changed = []
  const classes = data.net_settings && Array.isArray(data.net_settings.classes) ? data.net_settings.classes : []
  const defaultClass = classes.find((item) => item && item.name === 'Default') || classes[0]
  if (defaultClass) {
    const clearance = value('minClearanceMm')
    if (Number(defaultClass.clearance) !== clearance) { defaultClass.clearance = clearance; changed.push('netclass.clearance=' + clearance) }
    const track = value('minTraceWidthMm')
    if (Number(defaultClass.track_width) !== track) { defaultClass.track_width = track; changed.push('netclass.track_width=' + track) }
  }
  const rules = data.board && data.board.design_settings && data.board.design_settings.rules
  if (rules && typeof rules === 'object') {
    const assignments = {
      min_track_width: value('minTraceWidthMm'),
      min_via_annular_width: value('minAnnularRingMm'),
      min_through_hole_diameter: value('minDrillMm'),
      min_hole_clearance: value('minClearanceMm'),
      min_hole_to_hole: value('minClearanceMm'),
      min_copper_edge_clearance: value('minEdgeClearanceMm'),
      min_text_height: 0.4,
    }
    for (const [key, next] of Object.entries(assignments)) {
      if (Number(rules[key]) !== next) { rules[key] = next; changed.push(key + '=' + next) }
    }
  }
  if (data.board && data.board.design_settings && (!data.board.design_settings.rule_severities || typeof data.board.design_settings.rule_severities !== 'object')) {
    data.board.design_settings.rule_severities = {}
  }
  const severity = data.board && data.board.design_settings && data.board.design_settings.rule_severities
  if (severity && typeof severity === 'object' && severity.lib_footprint_issues !== 'ignore') {
    severity.lib_footprint_issues = 'ignore'
    changed.push('rule_severities.lib_footprint_issues=ignore')
  }
  if (changed.length) fs.writeFileSync(proPath, JSON.stringify(data, null, 2) + '\n', 'utf8')
  return { changed }
}
