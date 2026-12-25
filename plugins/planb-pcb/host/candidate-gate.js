// 候选采用门禁：把 Vulcan 等外部候选与源板、合同三方对账。
// 只有 exact 合同通过、DRC 0 错误、0 未连接、0 图板差异，且同规则族的警告数不增加，才判可采纳。
import fs from 'node:fs'
import path from 'node:path'
import { resolveProjectTarget, loadProjectModel } from './model.js'
import { runNativeDrc } from './native-drc.js'
import { verifyContractResult } from './zero-contract.js'
import { measureLayout } from './layout-quality.js'

const SYMMETRIC_TYPES = new Set(['resistor', 'capacitor', 'inductor'])

export const CANDIDATE_GATE_DEFINITION = {
  name: 'pcb_candidate_gate',
  description: '候选采用门禁：把 Vulcan 候选板与源板、合同逐项对照（exact expectedNets、KiCad DRC、未连接、图板一致性、新增警告、布局指标），给出可采纳 / 拒绝与理由。只审查，不修改任何板。',
  parameters: {
    type: 'object',
    properties: {
      candidate: { type: 'string', description: '候选板 .kicad_pcb 或候选目录。' },
      contract: { type: 'string', description: '该候选对应的合同 JSON 路径。' },
      baseline: { type: 'string', description: '可选：源板路径或目录；默认用 workspace/pcb/<合同名>。' },
    },
    required: ['candidate', 'contract'],
    additionalProperties: false,
  },
}

function boardOf(target) {
  if (String(target.targetPath || '').toLowerCase().endsWith('.kicad_pcb')) return target.targetPath
  const entry = fs.readdirSync(target.dir).find((file) => file.toLowerCase().endsWith('.kicad_pcb'))
  if (!entry) throw new Error('目录里找不到 .kicad_pcb：' + target.dir)
  return path.join(target.dir, entry)
}

function padKey(pad) { return String(pad.ref) + '.' + String(pad.pin) }

function padInfo(model) {
  const pads = (model.pcb && model.pcb.items || []).filter((item) => item && item.t === 'pad' && item.ref && item.pin !== undefined && item.pin !== null && String(item.pin) !== '')
  return pads
}

function normalizeWithSwaps(model, contract, swapRefs) {
  const expected = contract.expectedNets || {}
  const pads = padInfo(model)
  const actual = new Map()
  for (const pad of pads) {
    let key = padKey(pad)
    if (swapRefs.has(String(pad.ref))) {
      const parts = key.split('.')
      const pin = parts.pop()
      const ref = parts.join('.')
      const expectedPins = []
      for (const list of Object.values(expected)) for (const item of list) {
        const text = String(item)
        if (text.startsWith(ref + '.')) expectedPins.push(text.slice(ref.length + 1))
      }
      const other = expectedPins.find((candidate) => candidate !== pin)
      if (other) key = ref + '.' + other
    }
    actual.set(key, String(pad.net || '').trim())
  }
  const byNet = new Map()
  for (const [key, net] of actual) { if (!net) continue; const list = byNet.get(net) || []; list.push(key); byNet.set(net, list) }
  for (const [name, list] of Object.entries(expected)) {
    const expectedSet = list.map(String).slice().sort()
    const nets = [...new Set(expectedSet.map((key) => actual.get(key)).filter(Boolean))]
    if (nets.length !== 1) return false
    const actualSet = (byNet.get(nets[0]) || []).slice().sort()
    if (actualSet.length !== expectedSet.length || expectedSet.some((key, index) => key !== actualSet[index])) return false
  }
  for (const [key, net] of actual) if (net && !(Object.values(expected).flat().map(String).includes(key))) return false
  return true
}

function symmetricAnalysis(model, contract) {
  const expected = contract.expectedNets || {}
  const refs = new Set()
  for (const component of contract.components || []) {
    if (!SYMMETRIC_TYPES.has(String(component.type || '').toLowerCase())) continue
    const ref = String(component.name || '')
    const pins = []
    for (const list of Object.values(expected)) for (const item of list) if (String(item).startsWith(ref + '.')) pins.push(String(item))
    if (pins.length === 2) refs.add(ref)
  }
  const list = [...refs].filter((ref) => !normalizeWithSwaps(model, contract, new Set([ref])))
  // 先用「只有该器件引脚对调」是否能解释差异挑出嫌疑，再做小规模穷举确认。
  const suspects = []
  for (const ref of refs) {
    const before = normalizeWithSwaps(model, contract, new Set())
    if (!before) suspects.push(ref)
  }
  const active = (suspects.length ? suspects : [...refs]).slice(0, 12)
  if (normalizeWithSwaps(model, contract, new Set())) return { exact: true, symmetricEquivalent: true, swaps: [] }
  for (let mask = 1; mask < (1 << active.length); mask++) {
    const swaps = new Set(active.filter((_, index) => mask & (1 << index)))
    if (normalizeWithSwaps(model, contract, swaps)) return { exact: false, symmetricEquivalent: true, swaps: [...swaps].sort() }
  }
  return { exact: false, symmetricEquivalent: false, swaps: [] }
}

function warningSigs(model) {
  return (model.checks && model.checks.items || []).filter((item) => item.level === 'warn').map((item) => String(item.title || '') + '|' + String(item.detail || ''))
}

function warningFamilies(model) {
  const counts = {}
  for (const item of (model.checks && model.checks.items || [])) {
    if (item.level !== 'warn') continue
    const family = String(item.rule || item.id || item.title || 'warn')
    counts[family] = (counts[family] || 0) + 1
  }
  return counts
}

function diffLists(a, b) {
  const setB = new Set(b)
  return [...new Set(a)].filter((item) => !setB.has(item))
}

export async function runCandidateGate(args, runCtx) {
  const workspace = path.resolve(runCtx.workspacePath || '')
  const contractPath = path.resolve(workspace, String(args.contract || ''))
  if (!fs.existsSync(contractPath)) throw new Error('合同不存在：' + args.contract)
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
  const candidateTarget = resolveProjectTarget(workspace, args.candidate)
  const candidateBoard = boardOf(candidateTarget)
  const baselineInput = args.baseline || path.join('pcb', String(contract.name || ''))
  let baselineTarget = null
  try { baselineTarget = resolveProjectTarget(workspace, baselineInput) } catch { baselineTarget = null }
  if (baselineTarget && path.resolve(boardOf(baselineTarget)) === path.resolve(candidateBoard)) baselineTarget = null
  const baselineBoard = baselineTarget ? boardOf(baselineTarget) : ''
  const candidateDrc = await runNativeDrc({ workspace, boardFile: candidateBoard })
  if (!candidateDrc.available) throw new Error(candidateDrc.reason || 'KiCad DRC 不可用，无法做采用门禁')
  const candidateDrcPath = path.join(candidateTarget.dir, '候选DRC.json')
  fs.writeFileSync(candidateDrcPath, JSON.stringify(candidateDrc.report || {}, null, 2) + '\n', 'utf8')
  const candidateModel = loadProjectModel(candidateTarget, { drcReportPath: candidateDrcPath })
  const verify = verifyContractResult(candidateModel, contract)
  const analysis = symmetricAnalysis(candidateModel, contract)
  let baselineModel = null
  let baselineDrc = null
  if (baselineTarget) {
    let drcPath = path.join(baselineTarget.dir, '原生DRC.json')
    if (!fs.existsSync(drcPath)) {
      baselineDrc = await runNativeDrc({ workspace, boardFile: baselineBoard })
      drcPath = path.join(candidateTarget.dir, '基线DRC.json')
      fs.writeFileSync(drcPath, JSON.stringify(baselineDrc.report || {}, null, 2) + '\n', 'utf8')
    }
    baselineModel = loadProjectModel(baselineTarget, { drcReportPath: drcPath })
  }
  const candidateWarnings = warningSigs(candidateModel)
  const baselineWarnings = baselineModel ? warningSigs(baselineModel) : []
  const newWarnings = diffLists(candidateWarnings, baselineWarnings)
  const resolvedWarnings = diffLists(baselineWarnings, candidateWarnings)
  const candidateFamilies = warningFamilies(candidateModel)
  const baselineFamilies = baselineModel ? warningFamilies(baselineModel) : null
  const warningRegressions = baselineFamilies ? Object.keys(candidateFamilies).filter((family) => candidateFamilies[family] > (baselineFamilies[family] || 0)).map((family) => family + '：' + (baselineFamilies[family] || 0) + ' → ' + candidateFamilies[family]) : []
  const summary = candidateDrc.summary || {}
  const reasons = []
  if (!verify.ok) reasons.push('合同核对未完全通过：' + verify.errors.join('；'))
  if (analysis.symmetricEquivalent && !analysis.exact) reasons.push('网络连接只在「把非极性两端器件的引脚对调」后才等价（' + (analysis.swaps || []).join('、') + '）；不能算 exact 合同通过')
  if (Number(summary.errors || 0) > 0) reasons.push('KiCad DRC 错误 ' + summary.errors)
  if (Number(summary.unconnected || 0) > 0) reasons.push('未连接 ' + summary.unconnected)
  if (Number(summary.parity || 0) > 0) reasons.push('图板一致性差异 ' + summary.parity)
  if (warningRegressions.length) reasons.push('警告回退（按规则族）：' + warningRegressions.join('；'))
  const adoptable = reasons.length === 0
  const decision = adoptable ? '可采纳' : '拒绝'
  const candidateLayout = measureLayout(candidateModel)
  const baselineLayout = baselineModel ? measureLayout(baselineModel) : null
  const reportJson = {
    schema: 'planb-pcb/candidate-gate@1', contractId: contract.id || contract.name, candidateBoard, baselineBoard,
    decision, adoptable, reasons, exactContractPass: verify.ok, netChecks: verify.netChecks,
    symmetricEquivalent: analysis.symmetricEquivalent, symmetricSwaps: analysis.swaps || [],
    drc: summary, warnings: { candidate: candidateWarnings.length, baseline: baselineWarnings.length, new: newWarnings, resolved: resolvedWarnings, candidateFamilies, baselineFamilies, regressions: warningRegressions },
    layout: { candidate: candidateLayout, baseline: baselineLayout }, verifyErrors: verify.errors,
  }
  const jsonPath = path.join(candidateTarget.dir, '候选采用判定.json')
  const mdPath = path.join(candidateTarget.dir, '候选采用判定.md')
  fs.writeFileSync(jsonPath, JSON.stringify(reportJson, null, 2) + '\n', 'utf8')
  const lines = [
    '# 候选采用判定', '',
    '- 候选：' + path.relative(workspace, candidateBoard).split(path.sep).join('/'),
    '- 源板：' + (baselineBoard ? path.relative(workspace, baselineBoard).split(path.sep).join('/') : '（未找到，无法比较警告增量）'),
    '- 结论：**' + decision + '**', '',
    '| 检查 | 候选 | 基线 | 要求 |', '| --- | ---: | ---: | --- |',
    '| exact 合同 expectedNets | ' + (verify.ok ? '通过' : '未通过') + ' | — | 通过 |',
    '| KiCad DRC 错误 | ' + (summary.errors || 0) + ' | ' + (baselineModel && baselineModel.checks.drc ? (baselineModel.checks.drc.violations || 0) : '—') + ' | 0 |',
    '| 未连接 | ' + (summary.unconnected || 0) + ' | — | 0 |',
    '| 图板一致性差异 | ' + (summary.parity || 0) + ' | — | 0 |',
    '| 警告 | ' + candidateWarnings.length + ' | ' + (baselineModel ? baselineWarnings.length : '—') + ' | 按规则族不增加 |',
    '| 布局利用率 | ' + Number(candidateLayout.utilization || 0).toFixed(3) + ' | ' + (baselineLayout ? Number(baselineLayout.utilization || 0).toFixed(3) : '—') + ' | — |', '',
  ]
  if (analysis.symmetricEquivalent && !analysis.exact) lines.push('- 网络等价性：仅非极性两端器件引脚对调后可等价：' + ((analysis.swaps || []).join('、') || '无'), '')
  if (reasons.length) lines.push('## 拒绝理由', '', ...reasons.map((reason) => '- ' + reason), '')
  if (warningRegressions.length) lines.push('## 警告回退（按规则族）', '', ...warningRegressions.map((item) => '- ' + item), '')
  if (newWarnings.length) lines.push('## 警告明细变化（同规则计数不增加时，位置可变）', '', ...newWarnings.map((item) => '- ' + item.split('|')[0]), '')
  lines.push('说明：本工具只审查候选，不修改源板，也不自动替换源板。')
  fs.writeFileSync(mdPath, lines.join('\n') + '\n', 'utf8')
  return { ok: true, output: lines.join('\n'), deliverables: [{ path: mdPath, name: path.basename(mdPath), description: '候选采用判定' }, { path: jsonPath, name: path.basename(jsonPath), description: '候选采用判定数据' }], deliverable: mdPath, resultMeta: { decision, adoptable, reasons, exactContractPass: verify.ok, symmetricEquivalent: analysis.symmetricEquivalent, symmetricSwaps: analysis.swaps || [], drc: summary, newWarnings: newWarnings.length, warningRegressions, reportPath: mdPath } }
}
