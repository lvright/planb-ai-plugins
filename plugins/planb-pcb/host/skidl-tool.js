// 合同 → SKiDL 网表工具：不生成 PCB，只检查电路/网表是否接对。
import fs from 'node:fs'
import path from 'node:path'
import { validateZeroContract } from './zero-contract.js'
import { buildContractNetlist } from './netlist-preflight.js'
import { runSkidlNetlist } from './skidl-netlist.js'

export const SKIDL_DEFINITION = {
  name: 'pcb_skidl_netlist',
  description: '从 0 合同生成 SKiDL 块代码并只跑网表：合同 → block.py → SKiDL ERC → KiCad 网表 → expectedNets 对照。不生成 PCB；需要 python3 可 import skidl（pip install skidl 或 PLANB_SKIDL_PYTHONPATH）。',
  parameters: {
    type: 'object',
    properties: {
      contract: { type: 'string', description: '合同 JSON 路径（相对工作区或绝对）。合同需通过 zero-contract 校验。' },
      name: { type: 'string', description: '可选：覆盖输出目录名。' },
    },
    required: ['contract'],
    additionalProperties: false,
  },
}

function cell(value) { return String(value === undefined || value === null ? '' : value).replace(/\|/g, '\\|').replace(/\n/g, ' ') }

export async function runSkidlContract(args, runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法读取合同。')
  const contractPath = path.resolve(workspace, String(args.contract || ''))
  if (!fs.existsSync(contractPath)) throw new Error('合同文件不存在：' + args.contract)
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
  const validation = validateZeroContract(contract)
  if (!validation.ok) throw new Error('合同无效：' + validation.errors.join('；'))
  const preflight = buildContractNetlist(contract)
  if (!preflight.ok) throw new Error('接口合同网表预检未通过：' + preflight.errors.join('；'))
  const outDir = path.join(workspace, 'pcb', String(args.name || contract.name) + '-SKiDL')
  const result = runSkidlNetlist(contract, outDir)
  if (result.unavailable) throw new Error(result.error)
  if (!result.codePath) throw new Error(result.error || 'SKiDL 执行失败')

  const reportPath = path.join(outDir, 'SKiDL网表核对.md')
  const lines = []
  lines.push('# 从零合同 · SKiDL 网表', '')
  lines.push('- 合同：' + path.relative(workspace, contractPath).split(path.sep).join('/'))
  lines.push('- 数据来源：' + contract.sourcePolicy + '（只含合同 + 公开资料，未读取原版 PCB/网表）')
  lines.push('- 接口合同预检：' + preflight.nets.length + ' 个网络 / ' + preflight.connections.length + ' 条连接，一致')
  lines.push('- SKiDL ERC：错误 ' + result.erc.errors + ' / 警告 ' + result.erc.warnings)
  lines.push('- SKiDL 网表对照 expectedNets：' + result.compare.checks.filter((c) => c.ok).length + ' / ' + result.compare.checks.length + ' 通过')
  lines.push('- 结论：' + (result.ok ? '**通过**' : '**未通过**'))
  if (result.erc.messages && result.erc.messages.length) { lines.push('', '## ERC 消息', ''); for (const message of result.erc.messages) lines.push('- ' + message) }
  if (result.compare.errors.length) { lines.push('', '## 网表不一致', ''); for (const error of result.compare.errors) lines.push('- ' + error) }
  lines.push('', '| 合同网络 | 合同焊盘 | SKiDL 网络 | SKiDL 焊盘 | 结果 |', '| --- | --- | --- | --- | --- |')
  for (const check of result.compare.checks) lines.push('| ' + cell(check.expectedNet) + ' | ' + cell(check.expectedPads.join(', ')) + ' | ' + cell(check.actualNet) + ' | ' + cell(check.actualPads.join(', ')) + ' | ' + (check.ok ? '通过' : '未通过') + ' |')
  lines.push('', '产物：')
  lines.push('- ' + path.relative(workspace, result.codePath).split(path.sep).join('/') + '（SKiDL 块代码）')
  lines.push('- ' + path.relative(workspace, result.netPath).split(path.sep).join('/') + '（KiCad 网表）')
  lines.push('- ' + path.relative(workspace, result.jsonPath).split(path.sep).join('/') + '（SKiDL 原始结果）')
  fs.writeFileSync(reportPath, lines.join('\n') + '\n', 'utf8')

  const deliverables = [reportPath, result.codePath, result.netPath, result.jsonPath].filter(Boolean).map((file) => ({ path: file, name: path.basename(file), description: path.basename(file) }))
  const summary = [
    '## 从零合同 · SKiDL 网表',
    '- 合同：' + path.relative(workspace, contractPath).split(path.sep).join('/'),
    '- 接口合同预检：' + preflight.nets.length + ' 个网络 / ' + preflight.connections.length + ' 条连接',
    '- SKiDL ERC：错误 ' + result.erc.errors + ' / 警告 ' + result.erc.warnings,
    '- 网表对照 expectedNets：' + result.compare.checks.filter((c) => c.ok).length + ' / ' + result.compare.checks.length + ' 通过',
    '- 结论：' + (result.ok ? '通过' : '未通过'),
    '- 报告：' + path.relative(workspace, reportPath).split(path.sep).join('/'),
  ].join('\n')
  return {
    ok: true,
    output: summary,
    deliverables,
    deliverable: reportPath,
    resultMeta: { contractId: contract.id || contract.name, accepted: result.ok, ercErrors: result.erc.errors, ercWarnings: result.erc.warnings, expectedNets: result.compare.checks.length, skidlNets: result.compare.checks.filter((c) => c.ok).length, outputDir: outDir },
  }
}
