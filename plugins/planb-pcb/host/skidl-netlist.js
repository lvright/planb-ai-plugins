// 合同 → SKiDL 块代码 → 网表 → ERC → 对照 expectedNets。
// SKiDL 是可选后端：需要 python3 能 import skidl（或设置 PLANB_SKIDL_PYTHONPATH）。
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { buildContractNetlist } from './netlist-preflight.js'

const TWO_PIN_TYPES = new Set(['resistor', 'capacitor', 'inductor', 'led', 'diode', 'fuse'])

function padSplit(pad) {
  const key = String(pad)
  const dot = key.lastIndexOf('.')
  return { ref: key.slice(0, dot), pin: key.slice(dot + 1) }
}

function componentPins(contract, netlist) {
  const expectedByRef = new Map()
  for (const pads of Object.values(contract.expectedNets || {})) {
    for (const pad of pads || []) {
      const { ref, pin } = padSplit(pad)
      if (!expectedByRef.has(ref)) expectedByRef.set(ref, new Set())
      expectedByRef.get(ref).add(String(pin))
    }
  }
  return (contract.components || []).map((component) => {
    const numbers = new Set()
    const names = new Map()
    for (const [num, name] of Object.entries(component.pinLabels || {})) {
      numbers.add(String(num))
      names.set(String(num), String(name || 'pin' + num))
    }
    if (Array.isArray(component.pins)) {
      component.pins.forEach((name, index) => {
        numbers.add(String(index + 1))
        if (!names.has(String(index + 1))) names.set(String(index + 1), String(name || 'pin' + (index + 1)))
      })
    }
    for (const pin of expectedByRef.get(component.name) || []) numbers.add(String(pin))
    if (!numbers.size) {
      if (TWO_PIN_TYPES.has(String(component.type || '').toLowerCase())) { numbers.add('1'); numbers.add('2') }
      else if (String(component.type || '').toLowerCase() === 'pinheader') numbers.add('1')
    }
    if (!numbers.size) throw new Error('无法确定 ' + component.name + ' 的 SKiDL 引脚：请给 pinLabels、pins 或 expectedNets')
    const pins = [...numbers].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b))).map((num) => ({
      num, name: names.get(num) || ('pin' + num),
    }))
    return { name: component.name, value: String(component.value || ''), footprint: String(component.footprint || ''), pins }
  })
}

function connectionGroups(contract, netlist) {
  const padToNet = new Map()
  for (const [name, pads] of Object.entries(contract.expectedNets || {})) for (const pad of pads || []) padToNet.set(String(pad), name)
  const groups = new Map()
  for (const connection of netlist.connections || []) {
    const net = padToNet.get(connection.from) || padToNet.get(connection.to)
    if (!net || padToNet.get(connection.from) !== padToNet.get(connection.to)) continue
    if (!groups.has(net)) groups.set(net, [])
    groups.get(net).push([connection.from, connection.to])
  }
  return Object.fromEntries(groups)
}

export function buildSkidlCode(contract, netlist = buildContractNetlist(contract)) {
  const parts = componentPins(contract, netlist)
  const nets = Object.keys(contract.expectedNets || {})
  const groups = connectionGroups(contract, netlist)
  const data = JSON.stringify({ parts, nets, groups }, null, 2)
  return [
    'from skidl import *',
    'from skidl.pin import Pin, pin_types',
    'from skidl.logger import active_logger',
    'import json, os, sys',
    '',
    'DATA = json.loads(' + JSON.stringify(data) + ')',
    'PARTS = {}',
    'for spec in DATA["parts"]:',
    '    pins = [Pin(num=str(p["num"]), name=str(p["name"]), func=pin_types.PASSIVE) for p in spec["pins"]]',
    '    part = Part(name=spec["name"], tool=SKIDL, ref=spec["name"], pins=pins, footprint=spec["footprint"], value=spec["value"], tag=spec["name"])',
    '    PARTS[spec["name"]] = part',
    '',
    'NETS = {name: Net(name) for name in DATA["nets"]}',
    'for net_name, pairs in DATA["groups"].items():',
    '    net = NETS[net_name]',
    '    for a, b in pairs:',
    '        ra, na = a.rsplit(".", 1); rb, nb = b.rsplit(".", 1)',
    '        pa = PARTS[ra][int(na)] if na.isdigit() else PARTS[ra][na]',
    '        pb = PARTS[rb][int(nb)] if nb.isdigit() else PARTS[rb][nb]',
    '        net += pa; net += pb',
    '',
    'ERC()',
    'erc_errors = active_logger.error.count + active_logger.bare_error.count',
    'erc_warnings = active_logger.warning.count + active_logger.bare_warning.count',
    'out_path = os.environ["PLANB_SKIDL_JSON"]',
    'net_path = os.environ["PLANB_SKIDL_NET"]',
    'generate_netlist(tool=KICAD10, file_=net_path)',
    'nets = []',
    'for net in default_circuit.nets:',
    '    pads = []',
    '    for pin in net.pins:',
    '        ref = getattr(pin.part, "ref", "") or getattr(pin.part, "name", "")',
    '        pads.append(str(ref) + "." + str(pin.num))',
    '    nets.append({"name": str(net.name), "pads": sorted(set(pads))})',
    'with open(out_path, "w", encoding="utf-8") as f:',
    '    json.dump({"ercErrors": erc_errors, "ercWarnings": erc_warnings, "nets": nets}, f, ensure_ascii=False, indent=2)',
    '',
  ].join('\n')
}

export function skidlAvailable(env = process.env) {
  const pythonEnv = { ...env }
  const extra = env.PLANB_SKIDL_PYTHONPATH || env.SKIDL_PYTHONPATH
  if (extra) pythonEnv.PYTHONPATH = [extra, env.PYTHONPATH].filter(Boolean).join(path.delimiter)
  const probe = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', 'import skidl, skidl.pin'], { env: pythonEnv, timeout: 8000, encoding: 'utf8' })
  return probe.status === 0
}

export function compareSkidlNets(contract, skidlNets) {
  const errors = []
  const checks = []
  const expected = contract.expectedNets || {}
  const usableNets = (skidlNets || []).filter((net) => Array.isArray(net.pads) && net.pads.length > 0 && String(net.name) !== '__NOCONNECT')
  const actualByPads = new Map()
  for (const net of usableNets) actualByPads.set((net.pads || []).slice().sort().join(','), net)
  const byName = new Map(usableNets.map((net) => [String(net.name), net]))
  for (const [name, pads] of Object.entries(expected)) {
    const expectedPads = (pads || []).slice().sort()
    const actual = byName.get(name) || actualByPads.get(expectedPads.join(','))
    const actualPads = actual ? (actual.pads || []).slice().sort() : []
    const ok = expectedPads.length > 0 && expectedPads.join(',') === actualPads.join(',')
    checks.push({ expectedNet: name, expectedPads, actualNet: actual ? actual.name : '', actualPads, ok })
    if (!ok) errors.push(name + '：SKiDL 网表与 expectedNets 不一致（期望 ' + expectedPads.join(', ') + '；实际 ' + (actualPads.join(', ') || '无') + '）')
  }
  const expectedSets = new Set(Object.values(expected).map((pads) => (pads || []).slice().sort().join(',')))
  for (const net of usableNets) {
    if (!expectedSets.has((net.pads || []).slice().sort().join(','))) errors.push('SKiDL 多出合同外网络：' + net.name + '（' + (net.pads || []).join(', ') + '）')
  }
  return { ok: errors.length === 0, errors, checks }
}

export function runSkidlNetlist(contract, outDir, options = {}) {
  if (!skidlAvailable()) return { ok: false, unavailable: true, error: '未检测到 python3 的 skidl。请 pip install skidl，或设置 PLANB_SKIDL_PYTHONPATH 指向安装目录。' }
  const netlist = buildContractNetlist(contract)
  if (!netlist.ok) return { ok: false, error: '合同网表预检未通过：' + netlist.errors.join('；') }
  fs.mkdirSync(outDir, { recursive: true })
  const codePath = path.join(outDir, 'block.py')
  const netPath = path.join(outDir, contract.name + '.net')
  const jsonPath = path.join(outDir, 'skidl-result.json')
  fs.writeFileSync(codePath, buildSkidlCode(contract, netlist), 'utf8')
  const env = { ...process.env }
  const extra = process.env.PLANB_SKIDL_PYTHONPATH || process.env.SKIDL_PYTHONPATH
  if (extra) env.PYTHONPATH = [extra, process.env.PYTHONPATH].filter(Boolean).join(path.delimiter)
  env.PLANB_SKIDL_JSON = jsonPath
  env.PLANB_SKIDL_NET = netPath
  const run = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [codePath], { cwd: outDir, env, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 })
  if (!fs.existsSync(jsonPath)) return { ok: false, unavailable: false, error: 'SKiDL 未产出结果（exit ' + run.status + '）', stdout: run.stdout, stderr: run.stderr, codePath }
  const result = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  const compare = compareSkidlNets(contract, result.nets || [])
  const ercText = String(run.stdout || '') + '\n' + String(run.stderr || '')
  const ercErrorLines = (ercText.match(/^ERC ERROR:.*$/gm) || [])
  const ercWarningLines = (ercText.match(/^ERC WARNING:.*$/gm) || [])
  const erc = { errors: ercErrorLines.length, warnings: ercWarningLines.length, messages: [...ercErrorLines, ...ercWarningLines] }
  const ok = compare.ok && erc.errors === 0
  return { ok, unavailable: false, codePath, netPath, jsonPath, erc, compare, result, stdout: run.stdout, stderr: run.stderr }
}
