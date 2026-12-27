// 合同驱动的从零生成工具：先校验需求/接口合同，再生成单块，最后按 expectedNets 逐焊盘核对。
import fs from 'node:fs'
import path from 'node:path'
import { runCircuitGenerate } from './circuit-tool.js'
import { strictField } from './acceptance.js'
import { validateZeroContract, contractToCircuitSpec, verifyContractResult } from './zero-contract.js'
import { buildContractNetlist } from './netlist-preflight.js'
import { auditPartEvidence, partEvidenceMarkdown } from './part-evidence.js'

function field(value) {
  return String(value === undefined || value === null ? '' : value).replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

export const CONTRACT_DEFINITION = {
  name: 'pcb_contract_generate',
  description: '从 0 按“需求合同 + 接口合同”生成并验收一个电路块（block）：合同先声明器件、连接、expectedNets 和验收阈值，生成后逐焊盘核对实际网络与板框。只接受 sourcePolicy=from-scratch-public-specs-only 的合同，不读取原版 PCB 数据；适合 Thor 类整板按 M1/M2 逐块推进。',
  parameters: {
    type: 'object',
    properties: {
      contract: { type: 'string', description: '合同 JSON 路径（相对工作区或绝对路径）。合同里必须有 schema=planb-pcb/zero-contract@1、sourcePolicy=from-scratch-public-specs-only、board/components/connections/expectedNets/acceptance。' },
      name: { type: 'string', description: '可选：覆盖合同 name 的输出子目录名；默认使用合同 name。' },
      strict: strictField,
      compactLayout: { type: 'boolean', description: '可选：覆盖合同 compactLayout。' },
    },
    required: ['contract'],
    additionalProperties: false,
  },
}

function contractReport(contract, audit, context) {
  const lines = []
  lines.push('# 从零合同生成 · ' + contract.name, '')
  lines.push('- 阶段：' + contract.stage)
  lines.push('- 目标：' + contract.goal)
  lines.push('- 合同文件：' + context.contractLabel)
  lines.push('- 数据来源策略：' + contract.sourcePolicy + '（仅需求 + 公开资料，未读取原版 PCB / 网表）')
  if (Array.isArray(contract.sources) && contract.sources.length) {
    lines.push('- 公开依据：' + contract.sources.map((source) => typeof source === 'string' ? source : (source.title || source.url || '')).filter(Boolean).join('；'))
  }
  lines.push('- 板框：' + context.boardLabel)
  if (audit.netlistPreflight) lines.push('- 网表预检：' + audit.netlistPreflight.nets + ' 个网络 / ' + audit.netlistPreflight.connections + ' 条连接，与 expectedNets 一致')
  lines.push('', '## 合同网络核对', '', '| 合同网络 | 合同焊盘 | 实际网络名 | 结果 |', '| --- | --- | --- | --- |')
  for (const check of audit.netChecks) {
    lines.push('| ' + field(check.expectedNet) + ' | ' + field(check.expectedPads.join(', ')) + ' | ' + field(check.actualNet) + ' | ' + (check.ok ? '通过' : '未通过') + ' |')
  }
  lines.push('', '## 生成后检查', '')
  lines.push('- 文件检查：错误 ' + audit.summary.error + ' / 警告 ' + audit.summary.warn + ' / 提示 ' + (audit.summary.info || 0))
  lines.push('- 飞线：' + audit.unconnected)
  lines.push('- 原生 DRC：' + (audit.drcViolations === null ? '未运行' : audit.drcViolations + ' 个违规') + '；图板一致性差异：' + audit.parity)
  lines.push('- 原生 ERC · ' + (audit.erc?.native ? audit.erc.error + ' 项错误，' + audit.erc.warn + ' 项警告' : '未完成'))
  if (audit.drcByType && Object.keys(audit.drcByType).length) {
    lines.push('- 原生 DRC 类型：' + Object.entries(audit.drcByType).map(([key, value]) => key + ' ' + value).join('、'))
  }
  lines.push('- 板框核对：' + (audit.boardCheck.ok ? '通过' : '未通过') + '（' + audit.boardCheck.width + '×' + audit.boardCheck.height + ' mm，合同 ' + audit.boardCheck.expectedWidth + '×' + audit.boardCheck.expectedHeight + ' mm）')
  lines.push('- 器件核对：合同 ' + audit.expectedComponents.length + ' 个；生成 ' + audit.actualComponents.length + ' 个')
  if (context.partEvidence) lines.push('', partEvidenceMarkdown(context.partEvidence).trimEnd())
  if (audit.errors.length) {
    lines.push('', '## 未通过项', '')
    for (const error of audit.errors) lines.push('- ' + error)
  }
  lines.push('', '## 结论', '', audit.ok ? '**通过**：合同网络、板框、飞线与 DRC 门禁均满足。' : '**未通过**：需按上面未通过项修复后重跑。')
  lines.push('', '产物：')
  for (const file of context.files) lines.push('- ' + file)
  return lines.join('\n') + '\n'
}

export async function runContractGenerate(args, runCtx, settings = {}) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法读取合同或写入生成工程。')
  const contractPath = path.resolve(workspace, String(args.contract || ''))
  if (!fs.existsSync(contractPath)) throw new Error('合同文件不存在：' + args.contract)
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
  const validation = validateZeroContract(contract)
  if (!validation.ok) throw new Error('合同无效：' + validation.errors.join('；'))
  const netlist = buildContractNetlist(contract)
  if (!netlist.ok) throw new Error('接口合同网表预检未通过：' + netlist.errors.join('；'))
  const partEvidence = auditPartEvidence(contract)
  if (!partEvidence.ok) throw new Error('选型证据门禁未通过：' + partEvidence.errors.join('；'))

  const spec = contractToCircuitSpec(contract, args.name)
  if (typeof args.compactLayout === 'boolean') spec.compactLayout = args.compactLayout
  spec.strict = args.strict === true || contract.acceptance?.strict === true || contract.acceptance?.maxWarnings === 0
  let audit, model
  const generated = await runCircuitGenerate(spec, runCtx, settings, (checked) => {
    model = checked
    audit = verifyContractResult(checked, contract)
    audit.erc = checked.checks.erc
    return audit.errors
  })
  const dir = model.project.dir
  audit.ok = generated.ok && generated.resultMeta.accepted
  audit.errors = [...generated.resultMeta.blockers]
  audit.netlistPreflight = { ok: netlist.ok, nets: netlist.nets.length, connections: netlist.connections.length }
  audit.partEvidence = { ok: partEvidence.ok, rows: partEvidence.rows.length, local: partEvidence.rows.filter((row) => row.verifiedLocal).length, footprintMatches: partEvidence.rows.filter((row) => row.footprintMatches).length, warnings: partEvidence.warnings.length }

  const auditJsonPath = path.join(dir, '合同核对.json')
  const auditMdPath = path.join(dir, '合同核对.md')
  const netlistJsonPath = path.join(dir, '合同网表.json')
  const partEvidencePath = path.join(dir, '物料证据.json')
  fs.writeFileSync(netlistJsonPath, JSON.stringify({ schema: 'planb-pcb/contract-netlist@1', contractId: contract.id || contract.name, contractFile: contractPath, netlist }, null, 2) + '\n', 'utf8')
  fs.writeFileSync(partEvidencePath, JSON.stringify({ schema: 'planb-pcb/part-evidence@1', contractId: contract.id || contract.name, audit: partEvidence }, null, 2) + '\n', 'utf8')
  const files = [auditMdPath, auditJsonPath, netlistJsonPath, partEvidencePath]
  const report = contractReport(contract, audit, {
    contractLabel: path.relative(workspace, contractPath).split(path.sep).join('/'),
    boardLabel: model.board && model.board.bbox ? model.board.bbox.w + '×' + model.board.bbox.h + ' mm / ' + model.board.copperLayerCount + ' 层' : '无',
    files,
    partEvidence,
  })
  fs.writeFileSync(auditJsonPath, JSON.stringify({
    schema: 'planb-pcb/contract-audit@1', contractId: contract.id || contract.name, contractFile: contractPath,
    sourcePolicy: contract.sourcePolicy, generatedAt: new Date().toISOString(), ...audit,
  }, null, 2) + '\n', 'utf8')
  fs.writeFileSync(auditMdPath, report, 'utf8')

  const allDeliverables = [...[auditMdPath].map((file) => ({ path: file, name: path.basename(file), description: path.basename(file) })), ...(generated.deliverables || [])]
  const output = [
    '## 从零合同生成 · ' + contract.name,
    '- 合同：' + path.relative(workspace, contractPath).split(path.sep).join('/'),
    '- 网络核对：' + audit.netChecks.filter((check) => check.ok).length + ' / ' + audit.netChecks.length + ' 个合同网络通过',
    '- 网表预检：' + netlist.nets.length + ' 个网络 / ' + netlist.connections.length + ' 条连接，与 expectedNets 一致',
    '- 物料证据：' + partEvidence.rows.length + ' / ' + contract.components.length + ' 个 LCSC 料号；本地已核对 ' + partEvidence.rows.filter((row) => row.verifiedLocal).length + ' 个；封装一致 ' + partEvidence.rows.filter((row) => row.footprintMatches).length + ' 个',
    '- 检查：错误 ' + audit.summary.error + ' / 警告 ' + audit.summary.warn + ' / 飞线 ' + audit.unconnected + ' / 图板差异 ' + audit.parity,
    '- 结论：' + (audit.ok ? '通过' : '未通过'),
    '- 核对报告：' + path.relative(workspace, auditMdPath).split(path.sep).join('/'),
    '',
    generated.output,
  ].join('\n')
  return {
    ok: audit.ok,
    output,
    durationMs: Date.now() - started,
    deliverables: allDeliverables,
    deliverable: auditMdPath,
    resultMeta: { contractId: contract.id || contract.name, accepted: audit.ok, errors: audit.errors.length, expectedNets: audit.netChecks.length, netlistNets: netlist.nets.length, generatedName: spec.name },
  }
}
