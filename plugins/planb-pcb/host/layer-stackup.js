// 多层板堆叠规划：生成器受 tscircuit 层数上限限制时为 10 层，超过 10 层在 KiCad 板文件上扩展铜层表。
import { parseSexpr, isNode } from './sexpr.js'

export const MAX_COPPER_LAYERS = 32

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
    else if (index === 1 || index === inner) role = 'GND'
    else if (inner > 2 && index === Math.ceil(inner / 2)) role = 'PWR'
    layers.push({ name: 'In' + index + '.Cu', role })
  }
  layers.push({ name: 'B.Cu', role: 'signal' })
  return layers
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
