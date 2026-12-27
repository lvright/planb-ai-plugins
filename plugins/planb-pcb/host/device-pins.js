import fs from 'node:fs'
import { parseKicadSchematic } from './kicad-schematic.js'

// 按具体型号手册与标准符号库核对。相近料号或同系列其他封装不能套用这一表。
const devices = [
  { name: 'CH32V003F4P6', match: /^CH32V003F4P6$/, footprint: /TSSOP20/,
    roles: ['PD4', 'PD5', 'PD6', 'PD7', 'PA1', 'PA2', 'VSS', 'PD0', 'VDD', 'PC0', 'PC1', 'PC2', 'PC3', 'PC4', 'PC5', 'PC6', 'PC7', 'PD1', 'PD2', 'PD3'],
    note: '仅适用 TSSOP-20。请核对 7 脚 VSS 和 9 脚 VDD。' },
  { name: 'TJA1050', match: /^TJA1050(?:T(?:,11[28]|,51[58])?)?$/,
    roles: ['TXD', 'GND', 'VCC', 'RXD', 'VREF', 'CANL', 'CANH', 'S'], footprint: /SOIC8|SO8/ },
  { name: 'AMS1117-5.0', match: /^AMS1117-5\.0$/, roles: ['GND', 'VOUT', 'VIN'], footprint: /SOT223/,
    note: '该型号输入绝对上限为 15 V。' },
]

function discrepancies(device, pins) {
  const mismatches = []
  for (const { pin, name } of pins) {
    const expected = device.roles[Number(pin) - 1]
    const actual = String(name || '').trim().toUpperCase()
    // 引脚别名、纯编号或隐藏脚不能证明接错，只有已知功能被标在另一脚上才判冲突。
    if (expected && actual !== expected && device.roles.includes(actual)) {
      mismatches.push({ pin, detail: pin + ' 脚标为 ' + actual + '，应为 ' + expected })
    }
  }
  return mismatches
}

export function validateChipPins(ref, part, labels) {
  const device = devices.find((entry) => entry.match.test(part.toUpperCase()))
  if (!device || !labels) return
  const pins = Object.entries(labels).map(([key, name]) => ({
    pin: Array.isArray(labels) ? String(Number(key) + 1) : key.replace(/^pin/i, ''), name,
  }))
  const conflicts = discrepancies(device, pins)
  if (conflicts.length) throw new Error(ref + ' 与 ' + part + ' 的引脚定义冲突。' +
    conflicts.map((item) => item.detail).join('，') + '。请按数据手册核对后再生成。')
}

export function devicePinIssues(schematic, pcb, page = '') {
  const byRef = new Map()
  for (const item of schematic?.items || []) {
    if (item.t !== 'pin') continue
    if (!byRef.has(item.ref)) byRef.set(item.ref, [])
    byRef.get(item.ref).push(item)
  }
  const footprints = new Map((pcb?.footprints || []).map((fp) => [fp.ref, fp]))
  const pads = new Map()
  for (const item of pcb?.items || []) {
    if (item.t === 'pad') pads.set(item.ref + '.' + item.pin, item)
  }
  const issues = []
  for (const symbol of schematic?.symbols || []) {
    const { ref } = symbol
    const value = (symbol.value || '').trim().toUpperCase()
    const pins = byRef.get(ref) || []
    const explicit = devices.find((device) => device.match.test(value))
    const footprint = (footprints.get(ref)?.libId || symbol.footprint || '').toUpperCase().replace(/[-_]/g, '')
    // 老工程丢失料号时，只对完整功能集合与封装均吻合的器件给出条件提示。
    const candidate = (!value || value === '?') && devices.find((device) =>
      device.footprint.test(footprint) && device.roles.every((role) =>
        pins.some((pin) => String(pin.name || '').toUpperCase() === role)))
    const device = explicit || candidate
    if (!device) continue
    const conflicts = discrepancies(device, pins)
    if (!conflicts.length) continue
    const pad = pads.get(ref + '.' + conflicts[0].pin)
    issues.push({
      id: 'device-pinout-' + page + '-' + ref, rule: 'device-pinout', level: explicit ? 'error' : 'warn',
      title: ref + (explicit ? ' 引脚定义冲突' : ' 缺少型号，需核对脚序'),
      detail: (explicit ? value : '若采用 ' + device.name) + '，' +
        conflicts.map((entry) => entry.detail).join('，') + '。' + (device.note || '') + '请核对实物料号、封装及引脚定义。',
      refs: [ref], ...(pad ? { location: { x: pad.x, y: pad.y, layer: pad.layer, net: pad.net || '' } } : {}),
    })
  }
  return issues
}

export function assertDevicePins(files) {
  for (const file of files) {
    const { schematic } = parseKicadSchematic(fs.readFileSync(file, 'utf8'))
    const issue = devicePinIssues(schematic).find((item) => item.level === 'error')
    if (issue) throw new Error('引脚检查阻止制造导出。' + issue.title + '。' + issue.detail)
  }
}
