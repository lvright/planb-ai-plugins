import fs from 'node:fs'
import path from 'node:path'
import { CRITICAL, ELECTRICAL, PARITY, findKicadCli } from './fab-kicad.js'
import { builtinErc, nativeErc, nativeRevision } from './native-erc.js'
import { runNativeDrc } from './native-drc.js'
import { mergeKiCadDrc } from './drc-report.js'

export const strictField = {
  type: 'boolean',
  description: '要求零警告或消除全部问题后再交付时必须为 true。任一内置、原生 ERC 或 DRC 警告均阻止交付。关闭也不能放行错误、飞线、关键警告、排除项或缺失的原生检查。',
}

function advice(type) {
  if (type === 'pin_not_connected') return '核对实际脚号并补线。仅在手册允许悬空时显式标注未使用脚。'
  if (type === 'power_pin_not_driven') return '沿供电网核实真实电源输出与引脚电气类型，检查是否缺少电源连接。'
  if (/dangling|unconnected_wire_endpoint|multiple_net_names/.test(type)) return '将导线端点和网络标签对齐实际引脚，核对跨页同名连接。'
  if (/lib_symbol|footprint_link/.test(type)) return '核对工程库、封装焊盘和器件手册。'
  return ''
}

function ignoredRules(list, rules, critical) {
  const disabled = new Set(list)
  for (const [key, level] of Object.entries(rules || {})) if (level === 'ignore') disabled.add(key)
  return [...disabled].filter((key) => critical.has(key))
}

// 只接受同一版本源文件上的原生结果。外部导入报告可供排查，不能签收当前工程。
export async function inspectProject(model, { workspace, dir, strict = false, enabled = true, reasons = [], imported } = {}) {
  const { project, checks } = model
  const blockers = [...reasons]
  const local = { ...checks.summary }
  const file = project.boardFile
  const hasSource = project.sourceFormat !== 'eprj3' && project.schematicRoot
  if (!checks.coverage?.complete) blockers.push('板框或铜连接检查不完整')
  if (local.error) blockers.push('源文件检查有 ' + local.error + ' 项错误')
  if (checks.airwires?.length) blockers.push('仍有 ' + checks.airwires.length + ' 条飞线')
  if (checks.items.some((i) => i.id?.startsWith('unknown-part-') || i.id?.startsWith('missing-footprint-'))) blockers.push('缺少器件值、型号或封装')
  if (!hasSource || !project.nativeRevision || !model.schematic?.symbols?.length) blockers.push('主原理图缺失或解析不完整')
  if (!file || !project.boardRevision || !model.pcb?.footprints?.length) blockers.push('板文件缺失、无器件或版本不完整')
  let erc = null
  let drc = null
  const cli = enabled && findKicadCli(workspace)
  if (!cli) blockers.push(enabled ? '缺少原生检查运行时，请导入便携运行时后复查' : '跳过了原生检查')
  const settings = project.proFile && hasSource ? JSON.parse(fs.readFileSync(project.proFile, 'utf8')) : {}
  if (file && cli && project.sourceFormat !== 'eprj3') {
    drc = await runNativeDrc({ workspace, boardFile: file })
    if (!drc.report) blockers.push('原生 DRC 未完成。' + (drc.error || drc.reason || '请重试'))
    else {
      const report = drc.report
      if (dir) fs.writeFileSync(path.join(dir, '原生DRC.json'), drc.reportText)
      mergeKiCadDrc(model, report)
      if (!drc.parityChecked || !Array.isArray(report.schematic_parity)) blockers.push('缺少原生图板一致性检查')
      const disabled = ignoredRules((report.ignored_checks || []).map((i) => i.key),
        settings.board?.design_settings?.rule_severities, new Set([...CRITICAL, ...PARITY]))
      if (disabled.length) blockers.push('禁用了关键 DRC 规则 ' + disabled.join('、'))
      const bad = report.violations.filter((i) => i.severity !== 'warning' || i.excluded || CRITICAL.has(i.type) || PARITY.has(i.type))
      if (bad.length) blockers.push('DRC 错误、关键警告或排除项共 ' + bad.length + ' 处')
      if (drc.summary.unconnected || drc.summary.parity) blockers.push('未连接 ' + drc.summary.unconnected + ' 处，图板差异 ' + drc.summary.parity + ' 处')
    }
  }
  if (hasSource) {
    try {
      erc = cli ? await nativeErc({ ...project, workspace }) : builtinErc(project)
      if (dir) fs.writeFileSync(path.join(dir, erc.native ? '原生ERC.json' : '基础电气检查.json'), JSON.stringify(erc, null, 2) + '\n')
      const disabled = ignoredRules(erc.ignored, settings.erc?.rule_severities, ELECTRICAL)
      if (disabled.length) blockers.push('禁用了关键 ERC 规则 ' + disabled.join('、'))
      const bad = erc.issues.filter((i) => i.level === 'error' || i.excluded || ELECTRICAL.has(i.type))
      if (bad.length) blockers.push('电气错误、关键警告或排除项共 ' + bad.length + ' 处')
      checks.erc = { ...erc.summary, native: erc.native, version: erc.version, sheets: erc.sheets, excluded: erc.excluded }
      for (const [index, issue] of erc.issues.entries()) {
        checks.items.push({
          id: 'erc-' + index, source: erc.native ? 'kicad-erc' : 'builtin-erc', rule: 'erc:' + issue.type, level: issue.level,
          title: (erc.native ? '原生 ERC · ' : '基础检查 · ') + issue.title,
          detail: [issue.file, issue.sheet, issue.detail, advice(issue.type)].filter(Boolean).join(' · '), refs: [],
          ...(Number.isFinite(issue.x) && Number.isFinite(issue.y) ? { location: { layer: '原理图', x: issue.x, y: issue.y } } : {}),
        })
      }
      if (erc.revision !== project.nativeRevision || nativeRevision(project) !== project.nativeRevision) blockers.push('工程已变化，请重新加载并检查')
    } catch (error) {
      blockers.push('电气检查未完成。' + error.message)
    }
  }
  if (!erc?.native || !drc?.report || drc.version !== erc.version) blockers.push('缺少同版本的原生 ERC 与 DRC 结果')
  if (imported) {
    checks.items.push(...imported.map((item) => ({ ...item, id: 'imported-' + item.id, title: '外部报告 · ' + item.title })))
    if (imported.some((item) => item.level === 'error')) blockers.push('外部报告包含错误，请与当前版本核对')
  }
  const order = { error: 0, warn: 1, info: 2 }
  checks.items.sort((a, b) => order[a.level] - order[b.level])
  checks.summary = { error: 0, warn: 0, info: 0 }
  for (const item of checks.items) checks.summary[item.level]++
  if (strict && checks.summary.warn) blockers.push('零警告验收仍有 ' + checks.summary.warn + ' 项警告')
  checks.acceptance = { accepted: !blockers.length, strict, blockers, local }
  return checks.acceptance
}
