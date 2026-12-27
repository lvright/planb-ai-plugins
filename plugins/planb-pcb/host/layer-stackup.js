// 多层板堆叠规划：生成器受 tscircuit 层数上限限制时为 10 层，超过 10 层在 KiCad 板文件上扩展铜层表。
import { parseSexpr, isNode } from './sexpr.js'

export const MAX_COPPER_LAYERS = 32

const COPPER_OUTER_MM = 0.035
const COPPER_INNER_MM = 0.018
const DEFAULT_ER = 4.1

export function stackupFor(layerCount) {
  const count = Number(layerCount)
  if (!Number.isInteger(count) || count < 2 || count > MAX_COPPER_LAYERS) {
    throw new Error('铜层数必须是 2 到 ' + MAX_COPPER_LAYERS + ' 的整数。')
  }
  const inner = count - 2
  const layers = [{ name: 'F.Cu', role: 'signal' }]
  for (let index = 1; index <= inner; index++) {
    let role = 'signal'
    if (inner === 2) role = index === 1 ? 'GND' : 'PWR'
    else if (count === 20) {
      if (index === 9) role = 'PWR'
      else if (index % 2 === 1 || index === inner) role = 'GND'
    } else if (index === 1 || index === inner) role = 'GND'
    else if (inner > 2 && index === Math.ceil(inner / 2)) role = 'PWR'
    layers.push({ name: 'In' + index + '.Cu', role })
  }
  layers.push({ name: 'B.Cu', role: 'signal' })
  return layers
}

/** 返回可写入 KiCad setup.stackup 的物理叠层，厚度合计严格等于 boardThicknessMm。 */
export function physicalStackupFor(layerCount, options = {}) {
  const layers = stackupFor(layerCount)
  const boardThicknessMm = Number(options.boardThicknessMm ?? 3.2)
  const er = Number(options.er ?? DEFAULT_ER)
  const outerCopperMm = Number(options.outerCopperMm ?? COPPER_OUTER_MM)
  const innerCopperMm = Number(options.innerCopperMm ?? COPPER_INNER_MM)
  if (!Number.isFinite(boardThicknessMm) || boardThicknessMm <= 0) throw new Error('板厚必须是正数。')
  if (!Number.isFinite(er) || er < 1) throw new Error('介电常数必须不小于 1。')
  const copperTotal = outerCopperMm * 2 + innerCopperMm * Math.max(0, layers.length - 2)
  const dielectricTotal = boardThicknessMm - copperTotal
  const dielectricMm = dielectricTotal / Math.max(1, layers.length - 1)
  if (!(dielectricMm > 0)) throw new Error('板厚小于铜层总厚度，无法生成物理叠层。')
  const rows = []
  for (let index = 0; index < layers.length; index += 1) {
    const layer = layers[index]
    rows.push({ name: layer.name, type: 'copper', role: layer.role, thicknessMm: index === 0 || index === layers.length - 1 ? outerCopperMm : innerCopperMm })
    if (index < layers.length - 1) rows.push({ name: 'Dielectric ' + (index + 1), type: 'dielectric', role: 'dielectric', thicknessMm: dielectricMm, er })
  }
  const total = rows.reduce((sum, row) => sum + row.thicknessMm, 0)
  rows[rows.length - 1].thicknessMm += boardThicknessMm - total
  return { rows, boardThicknessMm, er, copperTotalMm: copperTotal, dielectricTotalMm: dielectricTotal }
}

function balancedEnd(text, start) {
  let depth = 0
  let quoted = false
  let escaped = false
  for (let index = start; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') quoted = false
      continue
    }
    if (char === '"') { quoted = true; continue }
    if (char === '(') depth += 1
    else if (char === ')' && --depth === 0) return index + 1
  }
  return -1
}

function stackupText(stackup) {
  const rows = stackup.rows.map((row) => row.type === 'copper'
    ? `    (layer "${row.name}" (type "copper") (thickness ${row.thicknessMm.toFixed(6)}))`
    : `    (layer "${row.name}" (type "core") (thickness ${row.thicknessMm.toFixed(6)}) (epsilon_r ${stackup.er.toFixed(4)}))`)
  return ['  (stackup', ...rows, '  )'].join('\n')
}

/** 把真实铜厚、介质厚度与 Er 写入 KiCad setup。原文件有旧叠层时完整替换。 */
export function writePhysicalStackup(pcbText, layerCount, options = {}) {
  const stackup = physicalStackupFor(layerCount, options)
  let text = String(pcbText)
  const general = text.match(/(\(general[\s\S]*?\n\s*\(thickness\s+)[^\s)]+(\))/)
  if (general) text = text.slice(0, general.index) + general[0].replace(general[0].match(/\(thickness\s+[^\s)]+/)[0], '(thickness ' + stackup.boardThicknessMm.toFixed(4)) + text.slice(general.index + general[0].length)
  const setupStart = text.search(/\(setup(?:\s|\))/)
  if (setupStart < 0) throw new Error('PCB 缺少 setup 节点，无法写入物理叠层。')
  const setupEnd = balancedEnd(text, setupStart)
  if (setupEnd < 0) throw new Error('PCB setup 节点不完整，无法写入物理叠层。')
  const setup = text.slice(setupStart, setupEnd)
  const oldStart = setup.search(/\(stackup(?:\s|\))/)
  const replacement = stackupText(stackup)
  let nextSetup
  if (oldStart >= 0) {
    const oldEnd = balancedEnd(setup, oldStart)
    if (oldEnd < 0) throw new Error('PCB 旧 stackup 节点不完整。')
    nextSetup = setup.slice(0, oldStart) + replacement + setup.slice(oldEnd)
  } else {
    const close = setup.lastIndexOf(')')
    nextSetup = setup.slice(0, close) + '\n' + replacement + '\n' + setup.slice(close)
  }
  return { text: text.slice(0, setupStart) + nextSetup + text.slice(setupEnd), stackup }
}

function layerNumber(name) {
  if (name === 'F.Cu') return 0
  if (name === 'B.Cu') return 31
  const match = /^In(\d+)\.Cu$/.exec(String(name))
  return match ? Number(match[1]) : null
}

function layerRecord(id, name, type) {
  return '    (' + id + ' ' + JSON.stringify(name) + ' ' + type + ')'
}

export function ensureCopperLayers(pcbText, layerCount) {
  const requested = stackupFor(layerCount)
  let layersNode = null
  let layersStart = -1
  let layersEnd = -1
  parseSexpr(pcbText, null, (node, start, end, depth) => {
    if (depth === 1 && node.name === 'layers') {
      layersNode = node
      layersStart = start
      layersEnd = end
    }
  })
  if (!layersNode) throw new Error('PCB 缺少图层表，无法扩展铜层。')
  const existing = new Set()
  const nonCopper = []
  for (const child of layersNode.items) {
    if (!isNode(child)) continue
    const name = String(child.items[0] ?? '')
    if (layerNumber(name) !== null) existing.add(name)
    else nonCopper.push('    (' + child.name + ' ' + child.items.map((item) => JSON.stringify(item)).join(' ') + ')')
  }
  const missing = requested.filter((layer) => !existing.has(layer.name))
  if (!missing.length) return { text: pcbText, added: [], layerCount: requested.length }
  const copperLines = requested.map((layer) => layerRecord(layerNumber(layer.name), layer.name, 'signal'))
  const lines = ['(layers', ...copperLines, ...nonCopper, '  )']
  const text = pcbText.slice(0, layersStart) + lines.join('\n') + pcbText.slice(layersEnd)
  return { text, added: missing.map((layer) => layer.name), layerCount: requested.length }
}
