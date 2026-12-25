// 从零硬件编译器的通用能力清单：阶段是固定的，具体板子只是数据；外部工具只做探测，不自动下载。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { findKicadCli } from './fab-kicad.js'
import { skidlAvailable } from './skidl-netlist.js'

export const CAPABILITIES_DEFINITION = {
  name: 'pcb_compiler_capabilities',
  description: '查看从零硬件编译器的核心分层和外部适配器状态：需求/接口合同、网表预检、SKiDL/atopile、嘉立创 EDA、Vulcan\'s Trials、Freerouting、KiCad DRC、openEMS 等。只探测环境，不读原版板，不生成工程。',
  parameters: { type: 'object', properties: {}, additionalProperties: false },
}

function which(command) {
  const result = spawnSync('which', [command], { encoding: 'utf8', timeout: 3000 })
  if (result.status === 0) return String(result.stdout || '').trim().split('\n')[0]
  return ''
}

function pythonModule(name) {
  const result = spawnSync('python3', ['-c', 'import ' + name], { encoding: 'utf8', timeout: 4000 })
  return result.status === 0
}

function freeroutingCache() {
  const home = process.env.PLANB_HOME || path.join(os.homedir(), '.planb-dsh')
  const root = path.join(home, 'cache', 'freerouting')
  try { return fs.existsSync(root) && fs.readdirSync(root).length > 0 } catch { return false }
}

export function probeCompilerCapabilities(workspace) {
  const kicad = findKicadCli(workspace || process.cwd())
  const vulcan = process.env.PLANB_VULCAN_TRIALS || which('vulcans-trials') || ''
  const easyeda = which('easyeda') || which('easyeda-agent') || ''
  const kforge = which('kforge') || ''
  const skidl = skidlAvailable()
  const atopile = Boolean(which('ato')) || pythonModule('atopile')
  const openems = Boolean(which('openEMS')) || pythonModule('openems')
  const gerber2ems = pythonModule('gerber2ems') || Boolean(which('gerber2ems'))
  const freerouting = freeroutingCache()

  return {
    stage: 'compiler-capabilities@1',
    layers: [
      { id: 'contract', title: '需求/接口合同', status: 'ready', detail: 'zero-contract schema；sourcePolicy 强制 from-scratch-public-specs-only' },
      { id: 'netlist', title: '合同 → 网表预检', status: 'ready', detail: 'netlist-preflight：并查集把 connections 解析为焊盘网络，逐组对照 expectedNets' },
      { id: 'skidl', title: 'SKiDL 网表后端', status: skidl ? 'ready' : 'optional-missing', detail: skidl ? 'python3 可 import skidl；pcb_skidl_netlist 跑 ERC + 网表对照' : '未检测到 skidl；pip install skidl 或设 PLANB_SKIDL_PYTHONPATH' },
      { id: 'schematic', title: '原理图/PCB 生成', status: 'ready', detail: 'tscircuit → KiCad 原理图 + PCB；atopile 尚未接入' },
      { id: 'parts', title: '选型/元件库', status: easyeda ? 'available' : 'partial', detail: easyeda ? '检测到 EasyEDA CLI：' + easyeda : '现有 pcb_part_search / 本地 LCSC 库；EasyEDA CLI 未就绪' },
      { id: 'placement', title: '布局引擎', status: vulcan ? 'external' : 'experimental', detail: vulcan ? 'Vulcan\'s Trials: ' + vulcan : '内置 packComponents（experimental）；Vulcan\'s Trials 未在 PATH/PLANB_VULCAN_TRIALS' },
      { id: 'routing', title: '布线引擎', status: 'ready', detail: 'tscircuit 自动布线；FreeRouting ' + (freerouting ? '已缓存' : '未检测到缓存') },
      { id: 'signoff', title: '验证与 signoff', status: 'ready', detail: kicad ? 'KiCad CLI DRC: ' + kicad : 'KiCad CLI 未检测到（只有内置检查）' },
      { id: 'adoption', title: '候选采用门禁', status: 'ready', detail: 'pcb_candidate_gate：exact expectedNets + KiCad DRC + 未连接 + 图板一致性 + 新增警告，拒绝质量回退' },
      { id: 'repair', title: 'DRC 自动修复循环', status: 'ready', detail: 'pcb_drc_repair_loop：加宽功率线、移过孔、轻移拐点，每次复检并重跑采用门禁（只改副本）' },
      { id: 'si', title: 'SI / EMC', status: gerber2ems || openems ? 'available' : 'not-connected', detail: 'gerber2ems=' + (gerber2ems ? 'yes' : 'no') + ' / openEMS=' + (openems ? 'yes' : 'no') + '；尚未接入合同流水线' },
    ],
    adapters: { kicad, vulcan, easyeda, kforge, skidl, atopile, openems, gerber2ems, freerouting },
  }
}

function cell(value) { return String(value).replace(/\|/g, '\\|') }

export async function runCompilerCapabilities(runCtx) {
  const caps = probeCompilerCapabilities(runCtx && runCtx.workspacePath)
  const lines = ['## 从零硬件编译器 · 能力清单', '', '| 层 | 状态 | 说明 |', '| --- | --- | --- |']
  for (const layer of caps.layers) lines.push('| ' + cell(layer.title) + ' | ' + layer.status + ' | ' + cell(layer.detail) + ' |')
  lines.push('', '当前真实链路：合同 → 网表预检 → tscircuit 生成 → 合同逐网核对 → KiCad 原生 DRC。')
  lines.push('已接入：合同预检 + SKiDL 网表后端（若环境有 skidl）；尚未接入：atopile、EasyEDA Pro CLI、Vulcan\'s Trials 布局、openEMS/gerber2ems SI 门禁。')
  return { ok: true, output: lines.join('\n'), capabilities: caps, resultMeta: { layers: caps.layers.length, adapters: caps.adapters } }
}
