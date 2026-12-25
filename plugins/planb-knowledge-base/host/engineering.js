'use strict'

/**
 * 知识库工程格式抽取：KiCad / 立创EDA / Gerber / PLC / CNC 等文本与轻量结构化解析。
 * 只依据文件内容做规则抽取，不执行任何程序，也不做真实的 EDA/CAM 仿真或验证。
 */

const fs = require('node:fs')

const PCB_FORMATS = {
  kicad_pro: 'KiCad 工程',
  kicad_pcb: 'KiCad PCB 版图',
  kicad_sch: 'KiCad 原理图',
  kicad_sym: 'KiCad 符号库',
  kicad_mod: 'KiCad 封装库',
  kicad_wks: 'KiCad 图框',
  kicad_dru: 'KiCad 设计规则',
  kicad_prl: 'KiCad 本地设置',
  eprj3: '立创EDA 专业版工程',
  esch2: '立创EDA 原理图',
  epcb2: '立创EDA PCB',
  epan2: '立创EDA 面板',
  gbr: 'Gerber 光绘',
  ger: 'Gerber 光绘',
  gbrjob: 'Gerber 作业单',
  gtl: 'Gerber 顶层铜',
  gbl: 'Gerber 底层铜',
  gts: 'Gerber 顶层阻焊',
  gbs: 'Gerber 底层阻焊',
  gto: 'Gerber 顶层丝印',
  gbo: 'Gerber 底层丝印',
  gko: 'Gerber 外框',
  gm1: 'Gerber 外框',
  gm2: 'Gerber 内框',
  gp1: 'Gerber 顶层焊膏',
  gp2: 'Gerber 底层焊膏',
  tl: 'Gerber 顶层铜',
  bl: 'Gerber 底层铜',
  ts: 'Gerber 顶层阻焊',
  bs: 'Gerber 底层阻焊',
  to: 'Gerber 顶层丝印',
  bo: 'Gerber 底层丝印',
  ko: 'Gerber 外框',
  drl: 'Excellon 钻孔',
  drill: 'Excellon 钻孔',
  xln: 'Excellon 钻孔',
  exc: 'Excellon 钻孔',
  ncd: 'Excellon 钻孔',
  dsn: 'Specctra 布线约束',
  ses: 'Specctra 布线结果',
  net: 'PCB 网表',
  cvg: 'IPC-2581 制造数据',
  ipc2581: 'IPC-2581 制造数据',
  brd: 'Eagle / 板级设计文件',
  sch: 'EDA 原理图',
  lbr: 'Eagle 元件库',
  pcbdoc: 'Altium PCB 文档',
  schdoc: 'Altium 原理图',
  prjpcb: 'Altium 工程',
  pcb: 'PADS / 通用 PCB 文件',
}

const PLC_FORMATS = {
  plc: 'PLC 项目',
  plcproj: 'PLC 工程',
  st: 'PLC 结构化文本（ST）',
  scl: 'PLC SCL 源程序',
  il: 'PLC 指令表（IL）',
  ld: 'PLC 梯形图',
  fbd: 'PLC 功能块图',
  awl: 'PLC 语句表（AWL）',
  l5x: 'PLC L5X 导出（Rockwell）',
  l5k: 'PLC L5K 导出（Rockwell）',
  rss: 'PLC RSS 项目（Rockwell）',
}

const CNC_FORMATS = {
  nc: 'CNC G 代码',
  ncc: 'CNC G 代码',
  nc1: 'CNC G 代码',
  cnc: 'CNC G 代码',
  gcode: 'CNC G 代码',
  ngc: 'CNC G 代码',
  tap: 'CNC G 代码',
  gco: 'CNC G 代码',
  eia: 'CNC 程序',
  mpf: 'CNC 主程序（Sinumerik）',
  spf: 'CNC 子程序（Sinumerik）',
  hnc: 'CNC 海德汉程序',
  apt: 'CNC APT 源程序',
  cls: 'CNC CL 刀位数据',
  nci: 'CNC NCI 刀位数据',
  pst: 'CNC 后处理器',
  cps: 'CNC 后处理器',
}

const PROGRAM_FORMATS = Object.assign({}, PLC_FORMATS, CNC_FORMATS)
const BINARY_PCB_EXTENSIONS = new Set(['pcbdoc', 'schdoc', 'prjpcb', 'pcb'])

function formatLabel(ext) {
  const key = String(ext || '').toLowerCase()
  return PCB_FORMATS[key] || PLC_FORMATS[key] || CNC_FORMATS[key] || ''
}

function readUtf8(file) {
  const text = fs.readFileSync(file, 'utf8')
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function roundNumber(value, digits) {
  const places = Number.isInteger(digits) ? digits : 3
  if (!Number.isFinite(value)) return null
  return Number(value.toFixed(places))
}

function numberText(value, digits) {
  const parsed = toNumber(value)
  if (parsed === null) return ''
  return String(roundNumber(parsed, digits === undefined ? 3 : digits))
}

function clip(text, limit) {
  const value = String(text || '')
  if (!limit || value.length <= limit) return value
  return value.slice(0, limit) + '\n…（内容过长已截断）'
}

function blockText(heading, lines) {
  const body = lines.filter((line) => line !== undefined && line !== null && String(line).trim() !== '').map(String)
  if (!heading) return body.join('\n')
  return ['## ' + heading].concat(body).join('\n')
}

function addToCount(counts, key, amount) {
  const name = String(key || '')
  if (!name) return
  const increment = Number(amount) || 1
  if (counts instanceof Map) counts.set(name, (counts.get(name) || 0) + increment)
  else counts[name] = (counts[name] || 0) + increment
}

function sortedCounts(counts) {
  const entries = counts instanceof Map ? Array.from(counts.entries()) : Object.entries(counts || {})
  return entries.sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
}

function flattenJson(value, depth, output) {
  const bucket = output || []
  const level = depth || 0
  if (value === null || value === undefined) return bucket
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    bucket.push(String(value))
    return bucket
  }
  if (level > 5) {
    bucket.push(JSON.stringify(value))
    return bucket
  }
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 300)) flattenJson(item, level + 1, bucket)
    return bucket
  }
  if (typeof value === 'object') {
    for (const [key, item] of Object.entries(value).slice(0, 300)) {
      if (item === null || item === undefined || item === '') continue
      bucket.push(key + ': ')
      flattenJson(item, level + 1, bucket)
    }
  }
  return bucket
}

function jsonBlockText(value, heading, limit) {
  const lines = flattenJson(value).map((line) => String(line).trim()).filter(Boolean)
  return blockText(heading, [clip(lines.join(' · '), limit || 200000)])
}

function parseSexpr(text) {
  let index = 0
  const length = text.length
  function skip() {
    while (index < length) {
      const code = text.charCodeAt(index)
      if (code === 32 || code === 9 || code === 10 || code === 13 || code === 12) index += 1
      else break
    }
  }
  function readString() {
    let value = ''
    index += 1
    while (index < length) {
      const char = text[index]
      index += 1
      if (char === '\\') {
        const escaped = text[index]
        index += 1
        if (escaped === undefined) break
        if (escaped === 'n') value += '\n'
        else if (escaped === 't') value += '\t'
        else if (escaped === 'r') value += '\r'
        else value += escaped
      } else if (char === '"') {
        return value
      } else {
        value += char
      }
    }
    return value
  }
  function readAtom() {
    const start = index
    while (index < length) {
      const char = text[index]
      if (char === ' ' || char === '\t' || char === '\n' || char === '\r' || char === '(' || char === ')') break
      index += 1
    }
    return text.slice(start, index)
  }
  function readExpr() {
    skip()
    if (text[index] !== '(') {
      if (text[index] === '"') return readString()
      return readAtom()
    }
    index += 1
    const items = []
    while (index < length) {
      skip()
      if (index >= length) break
      if (text[index] === ')') {
        index += 1
        return items
      }
      if (text[index] === '(') items.push(readExpr())
      else if (text[index] === '"') items.push(readString())
      else items.push(readAtom())
    }
    throw new Error('S 表达式括号未闭合')
  }
  const root = readExpr()
  return root
}

function listTag(node) {
  return Array.isArray(node) && typeof node[0] === 'string' ? node[0] : ''
}

function listChild(node, tag) {
  if (!Array.isArray(node)) return null
  for (let index = 1; index < node.length; index += 1) {
    const item = node[index]
    if (Array.isArray(item) && item[0] === tag) return item
  }
  return null
}

function listChildren(node, tag) {
  if (!Array.isArray(node)) return []
  return node.slice(1).filter((item) => Array.isArray(item) && item[0] === tag)
}

function listString(node) {
  if (!Array.isArray(node)) return ''
  if (typeof node[1] === 'string' || typeof node[1] === 'number') return String(node[1])
  return ''
}

function listValue(node, tag) {
  return listString(listChild(node, tag))
}

function listNumber(node, tag) {
  return toNumber(listValue(node, tag))
}

function parseTitleBlock(root) {
  const block = listChild(root, 'title_block')
  if (!block) return null
  const info = {}
  for (let index = 1; index < block.length; index += 1) {
    const item = block[index]
    if (!Array.isArray(item)) continue
    if (item[0] === 'comment') {
      const textValue = String(item[2] || '').trim()
      if (textValue) {
        if (!Array.isArray(info.comments)) info.comments = []
        info.comments.push(textValue)
      }
    } else if (typeof item[1] === 'string' && item[1].trim()) {
      info[item[0]] = item[1].trim()
    }
  }
  return Object.keys(info).length ? info : null
}

function titleBlockLines(titleBlock) {
  if (!titleBlock) return []
  const lines = []
  if (titleBlock.title) lines.push('- 图纸标题：' + titleBlock.title)
  if (titleBlock.date) lines.push('- 日期：' + titleBlock.date)
  if (titleBlock.rev) lines.push('- 版本：' + titleBlock.rev)
  if (titleBlock.company) lines.push('- 公司：' + titleBlock.company)
  if (Array.isArray(titleBlock.comments) && titleBlock.comments.length) lines.push('- 备注：' + titleBlock.comments.join('；'))
  return lines
}


function sideLabel(layer) {
  const value = String(layer || '')
  if (value === 'F.Cu') return '顶层'
  if (value === 'B.Cu') return '底层'
  if (value === 'F.SilkS' || value === 'F.Silkscreen') return '顶层丝印'
  if (value === 'B.SilkS' || value === 'B.Silkscreen') return '底层丝印'
  return value
}

function kicadStackup(root) {
  const setup = listChild(root, 'setup')
  const stackup = setup && listChild(setup, 'stackup')
  const layers = []
  if (!stackup) return layers
  for (const node of listChildren(stackup, 'layer')) {
    const entry = {
      name: listString(node),
      type: listValue(node, 'type'),
      thicknessMm: listNumber(node, 'thickness'),
      material: listValue(node, 'material'),
      epsilonR: listNumber(node, 'epsilon_r'),
      lossTangent: listNumber(node, 'loss_tangent'),
    }
    if (entry.name) layers.push(entry)
  }
  return layers
}

function edgeNodePoints(node) {
  const points = []
  const add = (child) => {
    if (!child) return
    const x = toNumber(child[1])
    const y = toNumber(child[2])
    if (x !== null && y !== null) points.push([x, y])
  }
  const tag = listTag(node)
  if (tag === 'gr_line' || tag === 'fp_line') {
    add(listChild(node, 'start'))
    add(listChild(node, 'end'))
    return points
  }
  if (tag === 'gr_rect' || tag === 'fp_rect') {
    add(listChild(node, 'start'))
    add(listChild(node, 'end'))
    return points
  }
  if (tag === 'gr_arc' || tag === 'fp_arc') {
    add(listChild(node, 'start'))
    add(listChild(node, 'mid'))
    add(listChild(node, 'end'))
    return points
  }
  if (tag === 'gr_circle' || tag === 'fp_circle') {
    const center = listChild(node, 'center')
    const end = listChild(node, 'end')
    if (center && end) {
      const cx = toNumber(center[1])
      const cy = toNumber(center[2])
      const ex = toNumber(end[1])
      const ey = toNumber(end[2])
      if (cx !== null && cy !== null && ex !== null && ey !== null) {
        const radius = Math.hypot(ex - cx, ey - cy)
        points.push([cx - radius, cy - radius], [cx + radius, cy + radius])
      }
    }
    return points
  }
  if (tag === 'gr_poly' || tag === 'fp_poly' || tag === 'gr_curve' || tag === 'fp_curve') {
    const pts = listChild(node, 'pts')
    if (pts) {
      for (const xy of listChildren(pts, 'xy')) {
        const x = toNumber(xy[1])
        const y = toNumber(xy[2])
        if (x !== null && y !== null) points.push([x, y])
      }
    }
    return points
  }
  return points
}

function kicadBoardBounds(root) {
  const points = []
  let primitiveCount = 0
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()
    if (!Array.isArray(node)) continue
    const tag = listTag(node)
    if (tag === 'gr_line' || tag === 'gr_rect' || tag === 'gr_arc' || tag === 'gr_circle' || tag === 'gr_poly' || tag === 'gr_curve' ||
        tag === 'fp_line' || tag === 'fp_rect' || tag === 'fp_arc' || tag === 'fp_circle' || tag === 'fp_poly' || tag === 'fp_curve') {
      if (listValue(node, 'layer') === 'Edge.Cuts') {
        const local = edgeNodePoints(node)
        if (local.length) {
          primitiveCount += 1
          for (const point of local) points.push(point)
        }
      }
      continue
    }
    for (let index = 1; index < node.length; index += 1) {
      if (Array.isArray(node[index])) stack.push(node[index])
    }
  }
  if (!points.length) return { bboxMm: null, pointCount: 0, primitiveCount: 0 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of points) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  return {
    bboxMm: [roundNumber(maxX - minX, 3), roundNumber(maxY - minY, 3)],
    pointCount: points.length,
    primitiveCount,
  }
}

function collectKicadBoardTexts(root) {
  const out = []
  const seen = new Set()
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()
    if (!Array.isArray(node)) continue
    if (listTag(node) === 'gr_text') {
      const value = listString(node).trim()
      if (value && !seen.has(value)) {
        seen.add(value)
        out.push(value)
      }
    }
    for (let index = 1; index < node.length; index += 1) {
      if (Array.isArray(node[index])) stack.push(node[index])
    }
  }
  return out.slice(0, 200)
}

/** KiCad 8/9 用 (net 1 "GND")；KiCad 10 的焊盘改为 (net "GND")，两者都收。 */
function collectKicadBoardNets(root) {
  const indexToName = new Map()
  for (const node of listChildren(root, 'net')) {
    const code = toNumber(node[1])
    const name = typeof node[2] === 'string' ? node[2].trim() : ''
    if (code !== null && name) indexToName.set(String(code), name)
  }
  const names = new Set()
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()
    if (!Array.isArray(node)) continue
    if (listTag(node) === 'net') {
      const second = typeof node[2] === 'string' ? node[2].trim() : ''
      const first = typeof node[1] === 'string' ? node[1].trim() : ''
      if (second) names.add(second)
      else if (first && !/^\d+$/.test(first)) names.add(first)
      else if (first && indexToName.has(first)) names.add(indexToName.get(first))
    }
    for (let index = 1; index < node.length; index += 1) {
      if (Array.isArray(node[index])) stack.push(node[index])
    }
  }
  return Array.from(names)
}

function kicadFootprintInfo(node) {
  const props = {}
  for (const property of listChildren(node, 'property')) {
    const key = String(property[1] || '').trim()
    const value = String(property[2] || '').trim()
    if (key) props[key] = value
  }
  let ref = props.Reference || ''
  let value = props.Value || ''
  for (const textNode of listChildren(node, 'fp_text')) {
    const kind = String(textNode[1] || '')
    if (kind === 'reference' && !ref) ref = String(textNode[2] || '')
    if (kind === 'value' && !value) value = String(textNode[2] || '')
  }
  const layer = listValue(node, 'layer')
  const attrs = []
  for (const attr of listChildren(node, 'attr')) {
    for (const item of attr.slice(1)) if (typeof item === 'string') attrs.push(item)
  }
  const properties = {}
  const excluded = new Set(['Reference', 'Value', 'Footprint', 'Datasheet', 'Description', 'Sheetfile', 'Sheetname'])
  for (const [key, propValue] of Object.entries(props)) {
    if (excluded.has(key) || !propValue) continue
    properties[key] = propValue
  }
  return {
    ref: ref || '',
    value: value || '',
    footprint: listString(node) || props.Footprint || '',
    layer: sideLabel(layer),
    side: layer || '',
    pads: listChildren(node, 'pad').length,
    attrs: attrs.join(' '),
    description: props.Description || '',
    properties,
  }
}

function kicadComponentLine(item) {
  const parts = [
    item.ref || '(无位号)',
    '值=' + (item.value || '—'),
    '封装=' + (item.footprint || '—'),
  ]
  if (item.layer) parts.push('层=' + item.layer)
  if (item.pads) parts.push('焊盘=' + item.pads)
  if (item.description) parts.push('描述=' + item.description)
  const props = Object.entries(item.properties || {}).slice(0, 12).map(([key, value]) => key + '=' + value)
  if (props.length) parts.push('属性：' + props.join('；'))
  return '- ' + parts.join(' | ')
}

function extractKicadPcb(file) {
  const source = readUtf8(file)
  const root = parseSexpr(source)
  if (listTag(root) !== 'kicad_pcb') throw new Error('不是 KiCad PCB 版图文件')
  const version = listValue(root, 'version')
  const generator = [listValue(root, 'generator'), listValue(root, 'generator_version')].filter(Boolean).join(' ')
  const general = listChild(root, 'general')
  const thicknessMm = general ? listNumber(general, 'thickness') : null
  const paper = listString(listChild(root, 'paper'))
  const layerNames = []
  const copperLayers = []
  const layersNode = listChild(root, 'layers')
  for (let index = 1; layersNode && index < layersNode.length; index += 1) {
    const entry = layersNode[index]
    if (!Array.isArray(entry) || entry.length < 3) continue
    const name = String(entry[1] || '')
    if (!name) continue
    layerNames.push(name)
    if (name.endsWith('.Cu')) copperLayers.push(name)
  }
  const stackup = kicadStackup(root)
  const nets = collectKicadBoardNets(root)
  const footprintNodes = listChildren(root, 'footprint')
  const components = footprintNodes.map(kicadFootprintInfo)
  const padCount = components.reduce((sum, item) => sum + item.pads, 0)
  const segmentNodes = listChildren(root, 'segment')
  const trackArcNodes = listChildren(root, 'arc')
  const viaNodes = listChildren(root, 'via')
  const zoneCount = listChildren(root, 'zone').length
  const trackWidths = new Map()
  const trackLayerCounts = new Map()
  for (const node of segmentNodes.concat(trackArcNodes)) {
    const width = listNumber(node, 'width')
    if (width !== null) addToCount(trackWidths, numberText(width, 3))
    const layer = listValue(node, 'layer')
    if (layer) addToCount(trackLayerCounts, layer)
  }
  const viaDrills = new Map()
  const viaSizes = new Map()
  for (const node of viaNodes) {
    const drill = listNumber(node, 'drill')
    const size = listNumber(node, 'size')
    if (drill !== null) addToCount(viaDrills, numberText(drill, 3))
    if (size !== null) addToCount(viaSizes, numberText(size, 3))
  }
  const bounds = kicadBoardBounds(root)
  const texts = collectKicadBoardTexts(root)
  const titleBlock = parseTitleBlock(root)
  const warnings = []
  if (!bounds.bboxMm) warnings.push('未找到 Edge.Cuts 板框图元，无法计算板框外包尺寸')
  const pcb = {
    format: 'kicad_pcb',
    version: version || '',
    generator: generator || '',
    paper: paper || '',
    thicknessMm: thicknessMm === null ? null : roundNumber(thicknessMm, 3),
    copperLayerCount: copperLayers.length,
    copperLayers,
    layerCount: layerNames.length,
    layers: layerNames,
    stackup,
    nets,
    netCount: nets.length,
    footprintCount: components.length,
    padCount,
    segmentCount: segmentNodes.length + trackArcNodes.length,
    viaCount: viaNodes.length,
    zoneCount,
    trackWidthsMm: Array.from(trackWidths.keys()).map(Number).filter(Number.isFinite).sort((a, b) => a - b),
    trackWidthCounts: sortedCounts(trackWidths),
    trackLayerCounts: sortedCounts(trackLayerCounts),
    viaDrillMm: Array.from(viaDrills.keys()).map(Number).filter(Number.isFinite).sort((a, b) => a - b),
    viaDrillCounts: sortedCounts(viaDrills),
    viaSizeCounts: sortedCounts(viaSizes),
    bboxMm: bounds.bboxMm,
    bboxPrimitives: bounds.primitiveCount,
    titleBlock,
    texts,
    components,
    warnings,
  }
  const l = []
  l.push(blockText('PCB 工程概况', [
    '- 文件类型：KiCad PCB 版图（kicad_pcb）',
    version ? '- 文件版本：' + version : '',
    generator ? '- 生成器：' + generator : '',
    paper ? '- 图幅：' + paper : '',
    thicknessMm !== null ? '- 板厚：' + numberText(thicknessMm, 3) + ' mm' : '',
    '- 铜层：' + copperLayers.length + ' 层' + (copperLayers.length ? '（' + copperLayers.join('、') + '）' : ''),
    '- 图层定义：' + layerNames.length + ' 层',
    bounds.bboxMm ? '- 板框外包尺寸：' + bounds.bboxMm[0] + ' × ' + bounds.bboxMm[1] + ' mm' : '- 板框：未找到 Edge.Cuts 板框图元',
    '- 器件：' + components.length + ' 个；焊盘：' + padCount + ' 个；走线：' + (segmentNodes.length + trackArcNodes.length) + ' 段；过孔：' + viaNodes.length + ' 个；铺铜区：' + zoneCount + ' 个',
    '- 网络：' + nets.length + ' 个',
    '- 设计文本：' + texts.length + ' 条',
    ...titleBlockLines(titleBlock),
  ]))
  const bomLines = components.slice(0, 2000).map(kicadComponentLine)
  l.push(blockText('PCB 器件清单（BOM）', bomLines.length ? bomLines : ['文件里没有 footprint 记录。']))
  if (nets.length) l.push(blockText('PCB 网络清单', ['- 网络 ' + nets.length + ' 个：' + nets.slice(0, 300).join('、')]))
  if (stackup.length) {
    l.push(blockText('PCB 叠层结构', stackup.map((item) => {
      const bits = [item.name]
      if (item.type) bits.push(item.type)
      if (item.thicknessMm !== null) bits.push(numberText(item.thicknessMm, 3) + ' mm')
      if (item.material) bits.push(item.material)
      if (item.epsilonR !== null) bits.push('εr=' + numberText(item.epsilonR, 3))
      if (item.lossTangent !== null) bits.push('tanδ=' + numberText(item.lossTangent, 4))
      return '- ' + bits.join(' | ')
    })))
  }
  const routingLines = []
  if (pcb.trackWidthsMm.length) routingLines.push('- 走线宽度（mm）：' + pcb.trackWidthsMm.join('、') + '；分布：' + pcb.trackWidthCounts.slice(0, 10).map(([key, count]) => key + ' × ' + count).join('、'))
  if (pcb.trackLayerCounts.length) routingLines.push('- 走线所在层：' + pcb.trackLayerCounts.slice(0, 16).map(([key, count]) => key + ' ' + count).join('、'))
  if (pcb.viaDrillMm.length) routingLines.push('- 过孔钻孔（mm）：' + pcb.viaDrillMm.join('、') + '；' + pcb.viaDrillCounts.slice(0, 10).map(([key, count]) => key + ' × ' + count).join('、'))
  if (pcb.viaSizeCounts.length) routingLines.push('- 过孔外径分布：' + pcb.viaSizeCounts.slice(0, 10).map(([key, count]) => key + ' ' + count).join('、'))
  if (bounds.bboxMm) routingLines.push('- Edge.Cuts 板框图元：' + bounds.primitiveCount + ' 个，坐标点 ' + bounds.pointCount + ' 个')
  if (routingLines.length) l.push(blockText('PCB 布线统计', routingLines))
  if (texts.length) l.push(blockText('PCB 图面文字', texts.map((item) => '- ' + item)))
  if (warnings.length) l.push(blockText('解析边界', warnings.concat(['本结果是文件文本规则抽取，不代表 DRC/ERC 已通过；投产前请在 KiCad 与工艺文件中核对。'])))
  const meta = {
    schema: 'KiCad PCB',
    version: version || undefined,
    generator: generator || undefined,
    units: 'mm',
    sizeMm: bounds.bboxMm ? bounds.bboxMm[0] + ' × ' + bounds.bboxMm[1] + ' mm' : undefined,
    layerCount: copperLayers.length,
    pcb,
  }
  return { text: l.filter(Boolean).join('\n\n'), meta, confidence: 'high' }
}


function kicadProperties(node) {
  const props = {}
  for (const property of listChildren(node, 'property')) {
    const key = String(property[1] || '').trim()
    const value = String(property[2] || '').trim()
    if (key) props[key] = value
  }
  return props
}

function uniqueStrings(values) {
  const seen = new Set()
  const out = []
  for (const value of values) {
    const textValue = String(value || '').trim()
    if (!textValue || seen.has(textValue)) continue
    seen.add(textValue)
    out.push(textValue)
  }
  return out
}

function extractKicadSchematic(file) {
  const source = readUtf8(file)
  const root = parseSexpr(source)
  if (listTag(root) !== 'kicad_sch') throw new Error('不是 KiCad 原理图文件')
  const version = listValue(root, 'version')
  const generator = [listValue(root, 'generator'), listValue(root, 'generator_version')].filter(Boolean).join(' ')
  const paper = listString(listChild(root, 'paper'))
  const libSymbols = listChild(root, 'lib_symbols')
  const libSymbolNodes = libSymbols ? listChildren(libSymbols, 'symbol') : []
  const libSymbolNames = libSymbolNodes.map((node) => listString(node)).filter(Boolean)
  const symbolNodes = listChildren(root, 'symbol')
  const components = []
  for (const node of symbolNodes) {
    const props = kicadProperties(node)
    const component = {
      ref: props.Reference || '',
      value: props.Value || '',
      footprint: props.Footprint || '',
      libId: listValue(node, 'lib_id'),
      unit: listNumber(node, 'unit'),
      description: props.Description || '',
      properties: {},
    }
    const excluded = new Set(['Reference', 'Value', 'Footprint', 'Datasheet', 'Description'])
    for (const [key, value] of Object.entries(props)) {
      if (excluded.has(key) || !value) continue
      component.properties[key] = value
    }
    components.push(component)
  }
  const labelNodes = listChildren(root, 'label').concat(listChildren(root, 'global_label'), listChildren(root, 'hierarchical_label'))
  const labels = uniqueStrings(labelNodes.map((node) => listString(node)))
  const textNodes = listChildren(root, 'text').concat(listChildren(root, 'text_box'))
  const texts = uniqueStrings(textNodes.map((node) => listString(node)))
  const sheets = listChildren(root, 'sheet').map((node) => {
    const props = kicadProperties(node)
    return { name: props.Sheetname || '', file: props.Sheetfile || '' }
  }).filter((item) => item.name || item.file)
  const wireCount = listChildren(root, 'wire').length
  const junctionCount = listChildren(root, 'junction').length
  const noConnectCount = listChildren(root, 'no_connect').length
  const busCount = listChildren(root, 'bus').length
  const titleBlock = parseTitleBlock(root)
  const warnings = []
  if (!symbolNodes.length) warnings.push('没有读取到顶层 symbol 实例（可能是空的原理图或版本格式不同）')
  const schematic = {
    format: 'kicad_sch',
    version: version || '',
    generator: generator || '',
    paper: paper || '',
    libSymbolCount: libSymbolNodes.length,
    libSymbols: libSymbolNames.slice(0, 200),
    symbolCount: symbolNodes.length,
    wireCount,
    junctionCount,
    noConnectCount,
    busCount,
    labelCount: labelNodes.length,
    labels,
    sheetCount: sheets.length,
    sheets,
    texts,
    titleBlock,
    components,
    warnings,
  }
  const l = []
  l.push(blockText('原理图概况', [
    '- 文件类型：KiCad 原理图（kicad_sch）',
    version ? '- 文件版本：' + version : '',
    generator ? '- 生成器：' + generator : '',
    paper ? '- 图幅：' + paper : '',
    '- 符号实例：' + symbolNodes.length + ' 个；库符号：' + libSymbolNodes.length + ' 个',
    '- 连线：' + wireCount + ' 条；节点：' + junctionCount + ' 个；网络标签：' + labelNodes.length + ' 个（不重复 ' + labels.length + ' 个）；未连接标记：' + noConnectCount + ' 个；总线：' + busCount + ' 条',
    '- 层次图纸：' + sheets.length + ' 个',
    ...titleBlockLines(titleBlock),
  ]))
  if (libSymbolNames.length) l.push(blockText('原理图库符号', ['- ' + libSymbolNames.slice(0, 200).join('、')]))
  const componentLines = components.slice(0, 2000).map((item) => {
    const bits = [item.ref || '(无位号)', '值=' + (item.value || '—')]
    if (item.footprint) bits.push('封装=' + item.footprint)
    if (item.libId) bits.push('库符号=' + item.libId)
    if (item.unit !== null) bits.push('单元=' + item.unit)
    if (item.description) bits.push('描述=' + item.description)
    const props = Object.entries(item.properties).slice(0, 10).map(([key, value]) => key + '=' + value)
    if (props.length) bits.push('属性：' + props.join('；'))
    return '- ' + bits.join(' | ')
  })
  if (componentLines.length) l.push(blockText('原理图器件清单（BOM）', componentLines))
  if (labels.length) l.push(blockText('原理图网络标签', ['- ' + labels.slice(0, 500).join('、')]))
  if (texts.length) l.push(blockText('原理图文字', texts.slice(0, 200).map((item) => '- ' + item)))
  if (sheets.length) l.push(blockText('层次图纸', sheets.map((item) => '- ' + (item.name || '未命名') + (item.file ? ' → ' + item.file : ''))))
  if (warnings.length) l.push(blockText('解析边界', warnings.concat(['原理图只按文件内容抽取，不代表 ERC 已通过。'])))
  const meta = {
    schema: 'KiCad Schematic',
    version: version || undefined,
    generator: generator || undefined,
    units: 'mm',
    size: paper || undefined,
    layerCount: 0,
    schematic,
  }
  return { text: l.join('\n\n'), meta, confidence: 'high' }
}

function extractKicadProject(file) {
  let parsed
  try { parsed = JSON.parse(readUtf8(file)) } catch { throw new Error('不是合法的 KiCad 工程 JSON') }
  if (!parsed || typeof parsed !== 'object') throw new Error('不是 KiCad 工程文件')
  const board = parsed.board && typeof parsed.board === 'object' ? parsed.board : {}
  const design = board.design_settings && typeof board.design_settings === 'object' ? board.design_settings : {}
  const netSettings = parsed.net_settings && typeof parsed.net_settings === 'object' ? parsed.net_settings : {}
  const classes = Array.isArray(netSettings.classes) ? netSettings.classes : []
  const metaInfo = parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {}
  const sheets = Array.isArray(parsed.sheets) ? parsed.sheets : []
  const names = sheets.map((item) => Array.isArray(item) ? item[1] : '').filter(Boolean)
  const topVars = parsed.text_variables && typeof parsed.text_variables === 'object' ? parsed.text_variables : {}
  const rules = design.rules && typeof design.rules === 'object' ? design.rules : null
  const title = metaInfo.filename || ''
  const lines = [
    '- 文件类型：KiCad 工程设置（kicad_pro）',
    title ? '- 工程文件：' + title : '',
    metaInfo.version !== undefined ? '- 格式版本：' + metaInfo.version : '',
    parsed.version !== undefined ? '- 工程版本：' + parsed.version : '',
    '- 图纸：' + (names.length ? names.join('、') : '未记录'),
    '- 网络类：' + classes.length + ' 个',
  ]
  for (const item of classes.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue
    const bits = [item.name || '未命名']
    if (item.track_width !== undefined) bits.push('线宽 ' + numberText(item.track_width, 3) + ' mm')
    if (item.clearance !== undefined) bits.push('间距 ' + numberText(item.clearance, 3) + ' mm')
    if (item.via_diameter !== undefined) bits.push('过孔外径 ' + numberText(item.via_diameter, 3) + ' mm')
    if (item.via_drill !== undefined) bits.push('过孔钻孔 ' + numberText(item.via_drill, 3) + ' mm')
    lines.push('- 网络类 ' + bits.join(' | '))
  }
  if (rules) lines.push('- 设计规则：' + jsonBlockText(rules).replace(/\n/g, ' ').slice(0, 1000))
  if (Array.isArray(design.track_widths) && design.track_widths.length) lines.push('- 线宽预设（mm）：' + design.track_widths.map((value) => numberText(value, 3)).join('、'))
  if (Array.isArray(design.via_dimensions) && design.via_dimensions.length) lines.push('- 过孔预设：' + design.via_dimensions.map((item) => JSON.stringify(item)).join('、'))
  if (Object.keys(topVars).length) lines.push('- 文本变量：' + Object.entries(topVars).slice(0, 50).map(([key, value]) => key + '=' + String(value)).join('；'))
  const pcbSettings = JSON.stringify({
    board: {
      design_settings: design,
      layer_pairs: board.layer_pairs,
      layer_presets: board.layer_presets,
      ipc2581: board.ipc2581,
    },
    net_settings: netSettings,
    text_variables: topVars,
    sheets,
  })
  const text = [
    blockText('KiCad 工程概况', lines),
    jsonBlockText(parsed, 'KiCad 工程设置全文', 240000),
    blockText('解析边界', ['kicad_pro 是工程设置与网络类参数，不含板上的实际走线与几何；板图请查看同名 .kicad_pcb。']),
  ].join('\n\n')
  const meta = {
    schema: 'KiCad Project',
    version: metaInfo.version !== undefined ? String(metaInfo.version) : undefined,
    projectFile: title || undefined,
    sheets: names,
    netClassCount: classes.length,
    pcb: {
      format: 'kicad_pro',
      version: String(parsed.version || ''),
      sheets: names,
      netClassCount: classes.length,
      netClasses: classes.slice(0, 50),
      networkClasses: classes.length,
      designRules: rules || undefined,
      trackWidthsMm: Array.isArray(design.track_widths) ? design.track_widths : [],
      viaDimensions: Array.isArray(design.via_dimensions) ? design.via_dimensions : [],
      components: [],
      warnings: [],
    },
  }
  return { text, meta, confidence: 'high' }
}

function extractKicadSymbolLib(file) {
  const source = readUtf8(file)
  const root = parseSexpr(source)
  if (listTag(root) !== 'kicad_symbol_lib') {
    return { text: blockText('符号库文字', [source.slice(0, 20000)]), meta: { schema: 'KiCad Symbol Library' }, confidence: 'medium' }
  }
  const version = listValue(root, 'version')
  const symbols = listChildren(root, 'symbol')
  const rows = []
  for (const node of symbols) {
    const props = kicadProperties(node)
    const name = listString(node)
    const description = props.ki_description || props.Description || ''
    const keyword = props.ki_keywords || ''
    let pinCount = 0
    const stack = [node]
    while (stack.length) {
      const item = stack.pop()
      if (!Array.isArray(item)) continue
      if (listTag(item) === 'pin') pinCount += 1
      for (let index = 1; index < item.length; index += 1) {
        if (Array.isArray(item[index])) stack.push(item[index])
      }
    }
    rows.push('- ' + (name || '(未命名)') + ' | 位号前缀=' + (props.Reference || '—') + ' | 引脚=' + pinCount + (description ? ' | ' + description : '') + (keyword ? ' | 关键字：' + keyword : ''))
  }
  const text = [
    blockText('KiCad 符号库概况', ['- 符号数量：' + symbols.length, version ? '- 文件版本：' + version : '', '- 生成器：' + (listValue(root, 'generator') || '—')]),
    blockText('符号清单', rows.length ? rows : ['没有 symbol 记录。']),
    blockText('解析边界', ['符号库只抽取符号名、属性、描述与引脚数量，不含实际电路连接。']),
  ].join('\n\n')
  return { text, meta: { schema: 'KiCad Symbol Library', version: version || undefined, pcb: { format: 'kicad_sym', symbols: symbols.length, components: [], warnings: [] } }, confidence: 'high' }
}

function extractKicadFootprint(file) {
  const source = readUtf8(file)
  const root = parseSexpr(source)
  if (listTag(root) !== 'footprint') {
    return { text: blockText('封装文件文字', [source.slice(0, 20000)]), meta: { schema: 'KiCad Footprint' }, confidence: 'medium' }
  }
  const props = kicadProperties(root)
  const name = listString(root) || listValue(root, 'name')
  const pads = listChildren(root, 'pad')
  const padNames = []
  for (const pad of pads) {
    const number = String(pad[1] || '')
    if (number) padNames.push(number)
  }
  const text = [
    blockText('KiCad 封装概况', [
      '- 封装名：' + (name || '—'),
      '- 图层：' + (listValue(root, 'layer') || '—'),
      '- 焊盘：' + pads.length + ' 个' + (padNames.length ? '（' + padNames.slice(0, 50).join('、') + (padNames.length > 50 ? ' 等' : '') + '）' : ''),
      props.description || props.Description ? '- 描述：' + (props.description || props.Description) : '',
      props.tags || props.ki_keywords ? '- 关键字：' + (props.tags || props.ki_keywords) : '',
      props.version ? '- 版本：' + props.version : '',
    ].filter(Boolean)),
    blockText('解析边界', ['封装库只抽取名称、属性与焊盘数量，不含电气网络。']),
  ].join('\n\n')
  return { text, meta: { schema: 'KiCad Footprint', pcb: { format: 'kicad_mod', pads: pads.length, components: [], warnings: [] } }, confidence: 'high' }
}

function extractKicadAux(file, ext) {
  const source = readUtf8(file)
  if (ext === 'kicad_prl') {
    try {
      const parsed = JSON.parse(source)
      return { text: jsonBlockText(parsed, 'KiCad 本地设置', 100000), meta: { schema: 'KiCad Local Settings' }, confidence: 'medium' }
    } catch {
      return { text: blockText('KiCad 本地设置', [clip(source, 100000)]), meta: { schema: 'KiCad Local Settings' }, confidence: 'low' }
    }
  }
  if (ext === 'kicad_dru') {
    return { text: blockText('KiCad 设计规则脚本', [clip(source, 100000)]), meta: { schema: 'KiCad Design Rules' }, confidence: 'high' }
  }
  if (ext === 'kicad_wks') {
    const fields = []
    const matcher = /\(tbtext\s+"((?:[^"\\]|\\.)*)"/g
    let match
    while ((match = matcher.exec(source))) fields.push(match[1].replace(/\\(["\\])/g, '$1'))
    const lines = ['- 文件类型：KiCad 图框/工作表（kicad_wks）']
    if (fields.length) lines.push('- 图框文字：' + uniqueStrings(fields).slice(0, 200).join('、'))
    return { text: blockText('KiCad 图框', lines), meta: { schema: 'KiCad Worksheet', pcb: { format: 'kicad_wks', components: [], warnings: [] } }, confidence: 'medium' }
  }
  return null
}


function parseEdaRecordLines(source) {
  const records = []
  let dropped = 0
  for (const raw of String(source || '').split('\n')) {
    const line = raw.replace(/\r$/, '').trim()
    if (!line) continue
    const separator = line.indexOf('||')
    if (separator <= 0) { dropped += 1; continue }
    try {
      const head = JSON.parse(line.slice(0, separator))
      const tail = line.endsWith('|') ? line.slice(separator + 2, -1) : line.slice(separator + 2)
      const body = tail.trim() ? JSON.parse(tail) : {}
      if (!head || typeof head !== 'object' || typeof head.type !== 'string') { dropped += 1; continue }
      records.push({ type: head.type, head, body: body && typeof body === 'object' ? body : {} })
    } catch {
      dropped += 1
    }
  }
  return { records, dropped }
}

function extractEdaProject(file) {
  let parsed
  try { parsed = JSON.parse(readUtf8(file)) } catch { throw new Error('不是合法的立创EDA 工程索引') }
  const profile = parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : {}
  const boards = Object.values(profile.boards || {}).map((item) => String(item && item.title ? item.title : '')).filter(Boolean)
  const schematics = Object.values(profile.schematics || {}).map((item) => String(item && item.name ? item.name : '')).filter(Boolean)
  const sheets = Object.values(profile.sheets || {}).map((item) => String(item && item.title ? item.title : '')).filter(Boolean)
  const pcbs = Object.values(profile.pcbs || {}).map((item) => String(item && item.title ? item.title : '')).filter(Boolean)
  const lines = [
    '- 文件类型：立创EDA 专业版工程索引（eprj3）',
    '- 工程名：' + (String(parsed.name || '') || '—'),
    parsed.content ? '- 工程标题：' + String(parsed.content) : '',
    parsed.format ? '- 格式：' + String(parsed.format) : '',
    '- 单板：' + (boards.join('、') || '—'),
    '- 原理图：' + (schematics.join('、') || '—'),
    '- 图纸：' + (sheets.join('、') || '—'),
    '- PCB：' + (pcbs.join('、') || '—'),
    parsed.pcb_count !== undefined ? '- 记录 PCB 数：' + parsed.pcb_count : '',
  ].filter(Boolean)
  const text = [
    blockText('立创EDA 工程概况', lines),
    jsonBlockText(parsed, '立创EDA 工程索引全文', 240000),
    blockText('解析边界', ['立创EDA 索引只包含工程结构与引用；原理图/PCB 内容在同目录的 .esch2/.epcb2 文件里。']),
  ].join('\n\n')
  const pcb = {
    format: 'eprj3',
    title: String(parsed.content || parsed.name || ''),
    boards,
    schematics,
    sheets,
    pcbs,
    components: [],
    warnings: [],
  }
  return { text, meta: { schema: '立创EDA 工程索引', pcb }, confidence: 'high' }
}

function extractEdaContainer(file, ext) {
  const source = readUtf8(file)
  const parsed = parseEdaRecordLines(source)
  const counts = {}
  const docTypes = []
  const titles = []
  const attrByParent = new Map()
  const attrKeys = new Map()
  const netNames = new Set()
  const texts = []
  const componentRecords = []
  for (const record of parsed.records) {
    addToCount(counts, record.type)
    const body = record.body || {}
    if (record.type === 'DOCHEAD' && body.docType) docTypes.push(String(body.docType))
    if (record.type === 'META') {
      if (body.title) titles.push(String(body.title))
      if (body.description) texts.push(String(body.description))
    }
    if (record.type === 'ATTR') {
      const parent = String(body.parentId || '')
      const key = String(body.key || '')
      const value = body.value === undefined || body.value === null ? '' : String(body.value)
      if (key) addToCount(attrKeys, key)
      if (parent && key) {
        if (!attrByParent.has(parent)) attrByParent.set(parent, {})
        attrByParent.get(parent)[key] = value
      }
      if (value && key && key !== 'Symbol' && key !== 'Footprint' && key !== 'Pin Name' && key !== 'Pin Number') {
        if (texts.length < 400) texts.push(key + ': ' + value)
      }
    }
    if (record.type === 'COMPONENT') componentRecords.push(record)
    if (typeof body.netName === 'string' && body.netName.trim()) netNames.add(body.netName.trim())
    if (typeof body.name === 'string' && body.name.trim() && record.type === 'NET') netNames.add(body.name.trim())
    if (record.type === 'TEXT' || record.type === 'TEXTBOX' || record.type === 'STRING') {
      const value = body.text || body.content || body.value
      if (typeof value === 'string' && value.trim()) texts.push(value.trim())
    }
  }
  const components = []
  const seenRefs = new Set()
  for (const record of parsed.records) {
    if (record.type !== 'COMPONENT') continue
    const attrs = attrByParent.get(String(record.head.id || '')) || {}
    const ref = String(attrs.Designator || attrs.Reference || '').trim()
    if (!ref || seenRefs.has(ref)) continue
    seenRefs.add(ref)
    components.push({
      ref,
      value: String(attrs.Name || attrs.Value || attrs.Comment || '').trim(),
      footprint: String(attrs.Footprint || '').trim(),
    })
  }
  if (!components.length) {
    for (const attrs of attrByParent.values()) {
      const ref = String(attrs.Designator || attrs.Reference || '').trim()
      if (!ref || seenRefs.has(ref)) continue
      seenRefs.add(ref)
      components.push({ ref, value: String(attrs.Name || attrs.Value || attrs.Comment || '').trim(), footprint: String(attrs.Footprint || '').trim() })
    }
  }
  const label = ext === 'esch2' ? '立创EDA 原理图' : ext === 'epcb2' ? '立创EDA PCB' : '立创EDA 面板'
  const lines = [
    '- 文件类型：' + label + '（' + ext + '）',
    docTypes.length ? '- 文档类型：' + docTypes.join('、') : '',
    titles.length ? '- 文档标题：' + uniqueStrings(titles).slice(0, 20).join('、') : '',
    '- 记录：' + parsed.records.length + ' 行' + (parsed.dropped ? '（另有 ' + parsed.dropped + ' 行无法解析）' : ''),
    '- 记录类型：' + sortedCounts(counts).slice(0, 20).map(([name, count]) => name + ' ' + count).join('、'),
    '- 器件位号：' + (components.length ? components.map((item) => item.ref).slice(0, 200).join('、') : '未读取到'),
    '- 网络名：' + (netNames.size ? Array.from(netNames).slice(0, 200).join('、') : '未读取到'),
  ].filter(Boolean)
  const text = [
    blockText('立创EDA 工程内容概况', lines),
    components.length ? blockText('立创EDA 器件', components.slice(0, 500).map((item) => '- ' + [item.ref, '值=' + (item.value || '—'), item.footprint ? '封装=' + item.footprint : ''].filter(Boolean).join(' | '))) : '',
    netNames.size ? blockText('立创EDA 网络名', ['- ' + Array.from(netNames).slice(0, 500).join('、')]) : '',
    texts.length ? blockText('立创EDA 文字与属性', uniqueStrings(texts).slice(0, 300).map((item) => '- ' + clip(item, 300))) : '',
    parsed.dropped ? blockText('解析边界', ['有 ' + parsed.dropped + ' 行容器记录无法解析，可能来自较新的立创EDA 版本；以上统计仅基于成功解析的记录。']) : '',
  ].filter(Boolean).join('\n\n')
  const pcb = {
    format: ext,
    title: uniqueStrings(titles).slice(0, 10).join('、'),
    componentCount: components.length,
    components,
    nets: Array.from(netNames).slice(0, 500),
    recordCounts: counts,
    records: parsed.records.length,
    dropped: parsed.dropped,
    warnings: parsed.dropped ? ['有 ' + parsed.dropped + ' 行记录无法解析'] : [],
  }
  return { text, meta: { schema: '立创EDA 容器', pcb }, confidence: parsed.dropped > parsed.records.length / 4 ? 'medium' : 'high' }
}

function gerberFunctionLabel(value) {
  const textValue = String(value || '')
  const first = textValue.split(',')[0].toLowerCase()
  const names = {
    copper: '铜层', soldermask: '阻焊', legend: '丝印', paste: '焊膏', solderpaste: '焊膏',
    profile: '外框', drill: '钻孔', keepsout: '禁布区', component: '器件层', other: '其他层',
  }
  if (names[first]) return names[first]
  return textValue || '未知功能'
}

function extractGerber(file) {
  const source = readUtf8(file)
  const attrs = {}
  const attrPattern = /%TF\.([^,*\n]+),?([^*]*)\*%/g
  let attrMatch
  while ((attrMatch = attrPattern.exec(source))) {
    const key = attrMatch[1].trim()
    if (key && attrs[key] === undefined) attrs[key] = attrMatch[2].trim()
  }
  const fileFunction = attrs.FileFunction || ''
  const polarity = attrs.FilePolarity || ''
  const unit = /%MOMM\*%/.test(source) ? 'mm' : (/%MOIN\*%/.test(source) ? 'inch' : '')
  const formatMatch = /%FS([^*]*)\*%/.exec(source)
  const fs = formatMatch ? formatMatch[1].trim() : ''
  const apertureCount = (source.match(/%ADD\d+/g) || []).length
  const macroCount = (source.match(/%AM/g) || []).length
  const drawCount = (source.match(/D0?1\*/g) || []).length
  const moveCount = (source.match(/D0?2\*/g) || []).length
  const flashCount = (source.match(/D0?3\*/g) || []).length
  const regionCount = (source.match(/G36\*/g) || []).length
  const comments = []
  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith('G04')) {
      const value = line.slice(3).replace(/\*$/, '').trim()
      if (value && comments.length < 80) comments.push(value)
    }
  }
  let decoder = 1
  if (fs.length >= 6) {
    const digits = /\d+/.exec(fs)
    if (digits) decoder = Math.pow(10, Number(digits[0].slice(-1)) || 1)
  }
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  let curX = 0
  let curY = 0
  for (const line of source.split(/\r?\n/)) {
    if (!line || line.startsWith('%') || line.startsWith('G04')) continue
    const xm = /X([+-]?\d+)/.exec(line)
    const ym = /Y([+-]?\d+)/.exec(line)
    if (!xm && !ym) continue
    if (xm) curX = Number(xm[1]) / decoder
    if (ym) curY = Number(ym[1]) / decoder
    if (xm || ym) {
      if (curX < minX) minX = curX
      if (curX > maxX) maxX = curX
      if (curY < minY) minY = curY
      if (curY > maxY) maxY = curY
    }
  }
  const bbox = Number.isFinite(minX) && Number.isFinite(maxX) ? [roundNumber(maxX - minX, 3), roundNumber(maxY - minY, 3)] : null
  const lines = [
    '- 文件类型：Gerber 光绘（RS-274X）',
    fileFunction ? '- 图层功能：' + fileFunction + '（' + gerberFunctionLabel(fileFunction) + '）' : '',
    polarity ? '- 极性：' + polarity : '',
    unit ? '- 单位：' + unit : '',
    fs ? '- 坐标格式：' + fs : '',
    '- 光圈（D 码）：' + apertureCount + ' 个；光圈宏：' + macroCount + ' 个',
    '- 图元：D01 绘制 ' + drawCount + ' 次、D02 移动 ' + moveCount + ' 次、D03 闪光 ' + flashCount + ' 次；区域填充 ' + regionCount + ' 个',
    bbox ? '- 坐标范围（近似）：' + bbox[0] + ' × ' + bbox[1] + ' ' + (unit || '') : '',
    attrs.GenerationSoftware ? '- 生成工具：' + attrs.GenerationSoftware : '',
    attrs.CreationDate ? '- 生成时间：' + attrs.CreationDate : '',
    attrs.SameCoordinates ? '- 坐标基准：' + attrs.SameCoordinates : '',
  ].filter(Boolean)
  const text = [
    blockText('Gerber 光绘概况', lines),
    comments.length ? blockText('Gerber 注释', comments.map((item) => '- ' + clip(item, 300))) : '',
  ].filter(Boolean).join('\n\n')
  return {
    text,
    meta: {
      schema: 'Gerber RS-274X',
      units: unit || undefined,
      pcb: {
        format: 'gerber',
        fileFunction,
        fileFunctionLabel: gerberFunctionLabel(fileFunction),
        polarity,
        apertureCount,
        macroCount,
        drawCount,
        moveCount,
        flashCount,
        regionCount,
        bboxMm: unit === 'mm' || !unit ? bbox : null,
        components: [],
        warnings: [],
      },
    },
    confidence: 'high',
  }
}

function extractExcellon(file) {
  const source = readUtf8(file)
  const lines = source.split(/\r?\n/)
  const unit = lines.some((line) => /^METRIC/.test(line)) || lines.some((line) => /^M71/.test(line)) ? 'mm' : (lines.some((line) => /^INCH/.test(line)) || lines.some((line) => /^M72/.test(line)) ? 'inch' : '')
  const fileFunctionMatch = /TF\.FileFunction,([^\n]+)/.exec(source)
  const fileFunction = fileFunctionMatch ? fileFunctionMatch[1].trim() : ''
  const toolDefs = new Map()
  const toolRe = /^T(\d+)(?:C([0-9.]+))?/
  for (const raw of lines) {
    const line = raw.trim()
    const match = toolRe.exec(line)
    if (match && match[2]) toolDefs.set(match[1], Number(match[2]))
  }
  const hits = new Map()
  let current = ''
  let totalHits = 0
  let slotCount = 0
  let measured = false
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith(';') || line.startsWith('M48') || line.startsWith('M30') || line.startsWith('%')) continue
    const select = /^T(\d+)$/.exec(line)
    if (select) { current = select[1]; continue }
    if (line.startsWith('G85') || line.endsWith('G85')) slotCount += 1
    if (/^[XY][+-]?[0-9.]+/.test(line)) {
      totalHits += 1
      measured = true
      if (current) hits.set(current, (hits.get(current) || 0) + 1)
    }
  }
  const toolText = Array.from(toolDefs.entries()).sort((a, b) => Number(a[0]) - Number(b[0])).map(([id, diameter]) => 'T' + id + '=' + numberText(diameter, 3) + (unit === 'inch' ? ' in' : ' mm') + (hits.get(id) ? ' × ' + hits.get(id) : ''))
  const hitLine = Array.from(hits.entries()).sort((a, b) => Number(a[0]) - Number(b[0])).map(([id, count]) => 'T' + id + ' ' + count + ' 孔')
  const l = [
    '- 文件类型：Excellon 钻孔文件',
    fileFunction ? '- 钻孔层类型：' + fileFunction : '',
    unit ? '- 单位：' + unit : '',
    '- 刀具数：' + toolDefs.size + ' 个',
    toolText.length ? '- 刀具与孔径：' + toolText.join('、') : '',
    '- 钻孔命中：' + totalHits + ' 个' + (hitLine.length ? '（' + hitLine.join('、') + '）' : ''),
    slotCount ? '- 槽孔（G85）：' + slotCount + ' 个' : '',
  ]
  return {
    text: blockText('Excellon 钻孔概况', l.filter(Boolean)),
    meta: {
      schema: 'Excellon Drill',
      units: unit || undefined,
      pcb: {
        format: 'excellon',
        fileFunction,
        toolCount: toolDefs.size,
        holeCount: totalHits,
        slotCount,
        tools: Array.from(toolDefs.entries()).map(([id, diameter]) => ({ id: 'T' + id, diameterMm: diameter, hits: hits.get(id) || 0 })),
        components: [],
        warnings: measured ? [] : ['未读取到钻孔坐标记录'],
      },
    },
    confidence: 'high',
  }
}

function extractGbrJob(file) {
  let parsed
  try { parsed = JSON.parse(readUtf8(file)) } catch { throw new Error('不是合法的 Gerber 作业单 JSON') }
  const specs = parsed.GeneralSpecs || {}
  const project = specs.ProjectId || {}
  const size = specs.Size || {}
  const files = Array.isArray(parsed.FilesAttributes) ? parsed.FilesAttributes : []
  const stackup = Array.isArray(parsed.MaterialStackup) ? parsed.MaterialStackup : []
  const l = [
    '- 文件类型：Gerber 制造作业单（gbrjob）',
    project.Name ? '- 工程名：' + project.Name : '',
    project.Revision ? '- 版本：' + project.Revision : '',
    specs.LayerNumber !== undefined ? '- 层数：' + specs.LayerNumber : '',
    specs.BoardThickness !== undefined ? '- 板厚：' + specs.BoardThickness + ' mm' : '',
    (size.X !== undefined && size.Y !== undefined) ? '- 板尺寸：' + size.X + ' × ' + size.Y + ' mm' : '',
    specs.Finish ? '- 表面处理：' + specs.Finish : '',
    '- 文件数：' + files.length,
    parsed.Header && parsed.Header.GenerationSoftware ? '- 生成器：' + [parsed.Header.GenerationSoftware.Vendor, parsed.Header.GenerationSoftware.Application, parsed.Header.GenerationSoftware.Version].filter(Boolean).join(' ') : '',
  ].filter(Boolean)
  const filesText = files.slice(0, 300).map((item) => '- ' + (item.Path || '—') + ' | ' + (item.FileFunction || '—') + (item.FilePolarity ? ' | ' + item.FilePolarity : ''))
  const stackupText = stackup.slice(0, 100).map((item) => '- ' + [item.Name || '—', item.Type || '', item.Thickness !== undefined ? item.Thickness + ' mm' : '', item.Material || '', item.Notes || ''].filter(Boolean).join(' | '))
  return {
    text: [
      blockText('Gerber 作业单概况', l),
      filesText.length ? blockText('Gerber 作业单文件列表', filesText) : '',
      stackupText.length ? blockText('Gerber 作业单叠层', stackupText) : '',
    ].filter(Boolean).join('\n\n'),
    meta: {
      schema: 'Gerber Job',
      units: 'mm',
      pcb: {
        format: 'gbrjob',
        layerCount: Number(specs.LayerNumber) || 0,
        thicknessMm: Number(specs.BoardThickness) || null,
        sizeMm: size.X !== undefined ? size.X + ' × ' + size.Y + ' mm' : undefined,
        finish: specs.Finish || '',
        fileCount: files.length,
        files: files.slice(0, 500),
        stackup: stackup.slice(0, 200),
        components: [],
        warnings: [],
      },
    },
    confidence: 'high',
  }
}


function extractSpecctraDsn(file) {
  const source = readUtf8(file)
  const layers = []
  const layerPattern = /^\s*\(layer\s+([^\s()]+)/gm
  let match
  while ((match = layerPattern.exec(source))) if (!layers.includes(match[1])) layers.push(match[1])
  const nets = []
  const netPattern = /\(net\s+("[^"]+"|\S+)\s+\(pins\s+([^)]*)\)/g
  while ((match = netPattern.exec(source))) {
    const name = match[1].replace(/^"|"$/g, '')
    const pins = match[2].trim().split(/\s+/).filter(Boolean)
    nets.push({ name, pins: pins.length, pinList: pins.slice(0, 80) })
  }
  const resolution = /\(resolution\s+(\w+)\s+(\d+)\)/.exec(source)
  const ruleMatch = /\(rule\s*[\s\S]{0,400}?\(width\s+(-?[\d.]+)\)[\s\S]{0,200}?\(clearance\s+(-?[\d.]+)\)/.exec(source)
  const viaNames = []
  const viaPattern = /\(via\s+"([^"]+)"\s*\)/g
  while ((match = viaPattern.exec(source))) if (!viaNames.includes(match[1])) viaNames.push(match[1])
  const boundary = /\(boundary\s+[\s\S]{0,2000}?\(path\s+pcb\s+\d+([^)]*)\)/.exec(source)
  const boundaryNumbers = boundary ? boundary[1].match(/-?\d+(?:\.\d+)?/g) || [] : []
  const l = [
    '- 文件类型：Specctra DSN 布线约束（Specctra Design）',
    resolution ? '- 分辨率：' + resolution[1] + ' ' + resolution[2] : '',
    '- 布线层：' + (layers.join('、') || '未读取到'),
    '- 网络：' + nets.length + ' 个' + (nets.length ? '（' + nets.slice(0, 60).map((item) => item.name + ' ' + item.pins + ' 引脚').join('、') + '）' : ''),
    ruleMatch ? '- 默认规则：线宽 ' + ruleMatch[1] + '，间距 ' + ruleMatch[2] : '',
    viaNames.length ? '- 过孔规格：' + viaNames.slice(0, 20).join('、') : '',
    boundaryNumbers.length ? '- 边界路径点数：' + Math.floor(boundaryNumbers.length / 2) : '',
  ].filter(Boolean)
  const netLines = nets.slice(0, 500).map((item) => '- ' + item.name + ' | ' + item.pins + ' 引脚：' + item.pinList.join(' '))
  return {
    text: [blockText('Specctra DSN 布线约束概况', l), netLines.length ? blockText('Specctra DSN 网络', netLines) : ''].filter(Boolean).join('\n\n'),
    meta: {
      schema: 'Specctra DSN',
      pcb: {
        format: 'dsn',
        layers,
        netCount: nets.length,
        nets: nets.slice(0, 500).map((item) => item.name),
        resolution: resolution ? resolution[0].slice(1, -1) : '',
        defaultRule: ruleMatch ? { width: Number(ruleMatch[1]), clearance: Number(ruleMatch[2]) } : undefined,
        viaNames: viaNames.slice(0, 50),
        components: [],
        warnings: [],
      },
    },
    confidence: 'high',
  }
}

function extractSpecctraSes(file) {
  const source = readUtf8(file)
  const session = /\(session\s+"?([^"\n()]+)"?/.exec(source)
  const base = /\(base_design\s+"?([^"\n()]+)"?/.exec(source)
  const placements = []
  const placePattern = /\(place\s+([^\s()]+)\s+(-?\d+)\s+(-?\d+)\s+(\S+)\s+(-?\d+)/g
  let match
  while ((match = placePattern.exec(source))) placements.push({ ref: match[1], x: match[2], y: match[3], side: match[4], orientation: match[5] })
  const wireCount = (source.match(/(?:^|[^\w])\(wire\b/g) || []).length
  const viaCount = (source.match(/(?:^|[^\w])\(via\b/g) || []).length
  const resolution = /\(resolution\s+(\w+)\s+(\d+)\)/.exec(source)
  const l = [
    '- 文件类型：Specctra SES 布线结果（Specctra Session）',
    session ? '- 会话：' + session[1] : '',
    base ? '- 基准设计：' + base[1] : '',
    resolution ? '- 分辨率：' + resolution[1] + ' ' + resolution[2] : '',
    '- 已放置器件：' + placements.length + ' 个' + (placements.length ? '（' + placements.slice(0, 40).map((item) => item.ref).join('、') + '）' : ''),
    '- 布线 wire：' + wireCount + '；via：' + viaCount,
  ].filter(Boolean)
  return {
    text: blockText('Specctra SES 布线结果概况', l),
    meta: {
      schema: 'Specctra SES',
      pcb: {
        format: 'ses',
        sessionName: session ? session[1] : '',
        baseDesign: base ? base[1] : '',
        placements: placements.slice(0, 500),
        wireCount,
        viaCount,
        components: placements.slice(0, 500).map((item) => ({ ref: item.ref, side: item.side, value: '', footprint: '' })),
        warnings: [],
      },
    },
    confidence: 'high',
  }
}

function looksLikeText(buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 4096))
  let zero = 0
  for (const byte of sample) if (byte === 0) zero += 1
  return zero / Math.max(1, sample.length) < 0.02
}

function binaryStringsOf(buffer) {
  const ascii = buffer.toString('latin1').match(/[\x20-\x7E]{4,}/g) || []
  const wide = buffer.toString('utf16le').match(/[\u0020-\u007E\u4E00-\u9FFF]{4,}/g) || []
  const seen = new Set()
  const values = []
  for (const item of ascii.concat(wide)) {
    const value = item.trim()
    if (value.length < 4 || value.length > 300) continue
    if (seen.has(value)) continue
    seen.add(value)
    values.push(value)
    if (values.length >= 4000) break
  }
  return values
}

function extractBinaryProject(file, ext) {
  const buffer = fs.readFileSync(file)
  const values = binaryStringsOf(buffer)
  const text = [
    blockText('二进制工程文件概况', [
      '- 文件类型：' + formatLabel(ext) + '（' + ext + '）',
      '- 文件大小：' + Math.round(buffer.length / 1024) + ' KB',
      '- 编码：二进制容器（只提取可打印字符串）',
    ]),
    blockText('可读字符串', values.slice(0, 1200).map((item) => '- ' + clip(item, 240))),
    blockText('解析边界', [
      '这是二进制工程文件，当前只提取可打印的 ASCII / UTF-16 字符串（如器件名、型号、备注），未解析原生对象结构与几何。',
      '完整对象、网络、层叠与设计规则请在原 EDA 软件中查看；不要据此判断 DRC 是否通过。',
    ]),
  ].join('\n\n')
  return {
    text,
    meta: {
      schema: 'EDA Binary Strings',
      pcb: { format: ext, components: [], stringCount: values.length, warnings: ['二进制工程文件只提取可读字符串'] },
    },
    confidence: 'low',
    note: '二进制工程文件：已提取可读字符串，未解析对象结构；完整内容请在原 EDA 软件中打开。',
  }
}

function extractEagleOrXml(file, ext) {
  const buffer = fs.readFileSync(file)
  const textValue = buffer.toString('utf8')
  if (!looksLikeText(buffer)) return extractBinaryProject(file, ext)
  if (!/<(?:eagle|board|schematic|library)\b/i.test(textValue)) {
    return {
      text: blockText('EDA 文本文件', [clip(textValue, 300000)]),
      meta: { schema: 'EDA Text', pcb: { format: ext, components: [], warnings: [] } },
      confidence: 'medium',
    }
  }
  const elements = []
  const elementPattern = /<element\b[^>]*\bname="([^"]+)"[^>]*\b(?:package|library)="([^"]*)"/g
  let match
  while ((match = elementPattern.exec(textValue))) elements.push({ ref: match[1], footprint: match[2] })
  const signals = []
  const signalPattern = /<signal\b[^>]*\bname="([^"]+)"/g
  while ((match = signalPattern.exec(textValue))) signals.push(match[1])
  const parts = []
  const partPattern = /<part\b[^>]*\bname="([^"]+)"[^>]*\b(?:deviceset|library)="([^"]*)"/g
  while ((match = partPattern.exec(textValue))) parts.push(match[1])
  const isBoard = /<board\b/i.test(textValue)
  const isSchematic = /<schematic\b/i.test(textValue) && !isBoard
  const lines = [
    '- 文件类型：' + (ext === 'lbr' ? 'Eagle 元件库' : isBoard ? 'Eagle 板图' : isSchematic ? 'Eagle 原理图' : 'Eagle XML 文件') + '（' + ext + '）',
    elements.length ? '- 器件：' + elements.length + ' 个' + '（' + elements.slice(0, 40).map((item) => item.ref).join('、') + '）' : '',
    signals.length ? '- 信号/网络：' + signals.length + ' 个' + '（' + signals.slice(0, 80).join('、') + '）' : '',
    parts.length ? '- 原理图元件：' + parts.length + ' 个' + '（' + parts.slice(0, 40).join('、') + '）' : '',
  ].filter(Boolean)
  const text = [
    blockText('Eagle / EDA 工程概况', lines),
    blockText('EDA 文件文字', [clip(textValue.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), 300000)]),
  ].join('\n\n')
  return {
    text,
    meta: {
      schema: 'Eagle XML',
      pcb: {
        format: ext,
        components: elements.slice(0, 500).map((item) => ({ ref: item.ref, value: '', footprint: item.footprint || '' })),
        signals: signals.slice(0, 500),
        parts,
        warnings: [],
      },
    },
    confidence: 'high',
  }
}

function extractIpc2581(file, ext) {
  const source = readUtf8(file)
  const netMatch = source.match(/<Net\b/gi) || []
  const componentMatch = source.match(/<Component\b/gi) || []
  const layerMatch = source.match(/<Layer\b/gi) || []
  return {
    text: blockText('IPC-2581 制造数据概况', [
      '- 文件类型：IPC-2581 制造数据（' + ext + '）',
      '- Net 标签：' + netMatch.length + '；Component 标签：' + componentMatch.length + '；Layer 标签：' + layerMatch.length,
      '- 原文节选：' + clip(source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), 300000),
    ]),
    meta: { schema: 'IPC-2581', pcb: { format: ext, components: [], warnings: [] } },
    confidence: 'medium',
  }
}

function extractNetlist(file, ext) {
  const source = readUtf8(file)
  return {
    text: blockText('PCB 网表', [clip(source, 300000)]),
    meta: { schema: 'PCB Netlist', pcb: { format: ext, components: [], warnings: [] } },
    confidence: 'medium',
  }
}


function plcConditionText(node) {
  if (!node || typeof node !== 'object') return ''
  if (node.type === 'contact') return (node.mode === 'NC' ? 'NOT ' : '') + String(node.device || '')
  if (node.type === 'compare') return String(node.left || '') + ' ' + String(node.op || '') + ' ' + String(node.rightKind === 'device' ? node.right : node.right ?? '')
  if (node.type === 'always') return 'ALWAYS'
  if (node.type === 'never') return 'NEVER'
  if (node.type === 'and' || node.type === 'or') {
    const parts = Array.isArray(node.items) ? node.items.map(plcConditionText).filter(Boolean) : []
    return '(' + parts.join(node.type === 'and' ? ' AND ' : ' OR ') + ')'
  }
  return String(node.type || '')
}

function plcOutputText(node) {
  if (!node || typeof node !== 'object') return ''
  const device = String(node.device || '')
  const kind = String(node.type || '')
  if (kind === 'coil') return '线圈 ' + device
  if (kind === 'set') return '置位 SET ' + device
  if (kind === 'reset') return '复位 RST ' + device
  if (kind === 'ton' || kind === 'tof') return kind.toUpperCase() + ' 定时器 ' + device + (node.presetMs !== undefined ? '，预设 ' + node.presetMs + ' ms' : '')
  if (kind === 'ctu') return 'CTU 计数器 ' + device + (node.preset !== undefined ? '，预设 ' + node.preset : '') + (node.reset ? '，复位条件 ' + plcConditionText(node.reset) : '')
  if (kind === 'move' || kind === 'add' || kind === 'sub') return kind.toUpperCase() + ' ' + device + (node.value !== undefined ? '，值 ' + JSON.stringify(node.value) : '')
  return kind + (device ? ' ' + device : '')
}

function extractPlcProject(file) {
  let project
  try { project = JSON.parse(readUtf8(file)) } catch { throw new Error('不是合法的 PLC 项目 JSON') }
  if (!project || typeof project !== 'object') throw new Error('PLC 项目内容不是对象')
  const io = Array.isArray(project.io) ? project.io : []
  const tags = Array.isArray(project.tags) ? project.tags : []
  const rungs = Array.isArray(project.rungs) ? project.rungs : []
  const scenarios = Array.isArray(project.scenarios) ? project.scenarios : []
  const controller = project.controller && typeof project.controller === 'object' ? project.controller : {}
  const controllerText = [controller.vendor, controller.model, controller.family].filter(Boolean).join(' / ')
  const header = blockText('PLC 项目概况', [
    '- 文件类型：PLC 项目（' + String(project.schema || '未标 schema') + '）',
    project.name ? '- 项目名：' + String(project.name) : '',
    project.description ? '- 说明：' + String(project.description) : '',
    controllerText ? '- 控制器：' + controllerText : '',
    project.scanMs !== undefined ? '- 扫描周期：' + project.scanMs + ' ms' : '',
    '- IO 点：' + io.length + ' 个；内部软元件：' + tags.length + ' 个；梯形图支路：' + rungs.length + ' 条；仿真场景：' + scenarios.length + ' 个',
  ])
  const iolines = io.slice(0, 1000).map((item) => '- ' + [String(item.address || ''), String(item.name || ''), item.direction === 'input' ? '输入' : item.direction === 'output' ? '输出' : String(item.direction || ''), item.comment ? String(item.comment) : ''].filter(Boolean).join(' | '))
  const tagLines = tags.slice(0, 1000).map((item) => {
    const bits = [String(item.address || ''), String(item.name || ''), String(item.type || '')]
    if (item.presetMs !== undefined) bits.push('预设 ' + item.presetMs + ' ms')
    if (item.preset !== undefined) bits.push('预设 ' + item.preset)
    if (item.initial !== undefined) bits.push('初值 ' + JSON.stringify(item.initial))
    if (item.comment) bits.push(String(item.comment))
    return '- ' + bits.join(' | ')
  })
  const rungLines = rungs.slice(0, 1000).map((rung) => {
    const cond = plcConditionText(rung.condition || rung.conditions)
    const outputs = Array.isArray(rung.outputs) ? rung.outputs.map(plcOutputText) : []
    const bits = [String(rung.id || ''), rung.comment ? String(rung.comment) : '', cond ? '条件 ' + cond : '', outputs.length ? '输出：' + outputs.join('；') : '']
    return '- ' + bits.filter(Boolean).join(' | ')
  })
  const scenarioLines = []
  for (const scenario of scenarios.slice(0, 50)) {
    scenarioLines.push('- ' + [String(scenario.name || scenario.id || '场景'), scenario.description ? String(scenario.description) : '', scenario.durationMs !== undefined ? scenario.durationMs + ' ms' : ''].filter(Boolean).join(' | '))
    if (Array.isArray(scenario.expect)) {
      for (const exp of scenario.expect.slice(0, 100)) {
        scenarioLines.push('  - 断言 @' + exp.atMs + ' ms：' + exp.device + ' ' + (exp.op || '==') + ' ' + JSON.stringify(exp.value) + (exp.comment ? '（' + exp.comment + '）' : ''))
      }
    }
  }
  const extra = []
  for (const key of ['assumptions', 'openQuestions', 'notes']) {
    const list = Array.isArray(project[key]) ? project[key] : []
    if (list.length) extra.push(blockText('PLC 项目' + (key === 'assumptions' ? '假设' : key === 'openQuestions' ? '待确认' : '说明'), list.slice(0, 100).map((item) => '- ' + String(item))))
  }
  const text = [
    header,
    iolines.length ? blockText('PLC IO 清单', iolines) : '',
    tagLines.length ? blockText('PLC 内部软元件', tagLines) : '',
    rungLines.length ? blockText('PLC 梯形图支路', rungLines) : '',
    scenarioLines.length ? blockText('PLC 仿真场景与断言', scenarioLines) : '',
    ...extra,
    blockText('解析边界', ['PLC 项目按 JSON 内容做文本抽取，未执行程序逻辑或仿真；地址、互锁与安全回路以原项目与控制器为准。']),
  ].filter(Boolean).join('\n\n')
  const meta = {
    schema: String(project.schema || 'planb-plc'),
    program: {
      category: 'plc',
      language: 'planb-plc / 梯形图项目',
      programName: String(project.name || ''),
      controller: controllerText,
      scanMs: project.scanMs,
      ioCount: io.length,
      tagCount: tags.length,
      rungCount: rungs.length,
      scenarioCount: scenarios.length,
      io: io.slice(0, 500),
      tags: tags.slice(0, 500),
    },
  }
  return { text, meta, confidence: 'high' }
}

function extractPlcText(file, ext) {
  const source = readUtf8(file)
  const languageNames = {
    st: 'Structured Text (ST)', scl: 'Siemens SCL', il: 'Instruction List (IL)', ld: 'Ladder Diagram',
    fbd: 'Function Block Diagram', awl: 'AWL / 语句表', l5x: 'Rockwell L5X', l5k: 'Rockwell L5K',
    plcproj: 'PLC 工程文件',
  }
  const language = languageNames[ext] || ext.toUpperCase()
  const lines = source.split(/\r?\n/)
  const programNames = []
  const declarations = []
  const varNames = []
  let varCount = 0
  for (const line of lines) {
    const program = /^\s*(?:PROGRAM|FUNCTION_BLOCK|FUNCTION|PROGRAM_BLOCK|ORGANIZATION_BLOCK)\s+([^\s(;]+)/i.exec(line)
    if (program) programNames.push(program[1])
    const declaration = /^\s*([A-Za-z_][\w.]*)\s*(?:AT\s+([^\s:;]+)\s*)?:\s*([A-Za-z_][\w.]*)\s*(?::=\s*([^;]+))?\s*;/.exec(line)
    if (declaration) {
      varCount += 1
      if (varNames.length < 200) varNames.push(declaration[1])
      if (declarations.length < 300) declarations.push('- ' + [declaration[1], declaration[2] ? 'AT ' + declaration[2] : '', declaration[3], declaration[4] ? ':= ' + declaration[4].trim() : ''].filter(Boolean).join(' | '))
    }
  }
  const instructions = new Map()
  if (ext === 'il' || ext === 'awl') {
    for (const line of lines) {
      const match = /^\s*([A-Z]{2,6})\b/.exec(line.toUpperCase())
      if (match) addToCount(instructions, match[1])
    }
  }
  const commentCount = (source.match(/\(\*[\s\S]*?\*\)|\(\*.*?\*\)|^\s*\/\/.*$/gm) || []).length
  const l = [
    '- 文件类型：' + language + '（' + ext + '）',
    programNames.length ? '- 程序块：' + uniqueStrings(programNames).slice(0, 30).join('、') : '',
    '- 行数：' + lines.length,
    '- 变量声明：' + varCount + ' 条',
    commentCount ? '- 注释行：' + commentCount : '',
    instructions.size ? '- 指令分布：' + sortedCounts(instructions).slice(0, 20).map(([key, count]) => key + ' ' + count).join('、') : '',
  ].filter(Boolean)
  const text = [
    blockText('PLC 程序概况', l),
    declarations.length ? blockText('PLC 变量声明', declarations) : '',
    blockText('PLC 程序正文', [clip(source, 300000)]),
    blockText('解析边界', ['PLC 源码只做文本与声明抽取，未在 PLC IDE 中编译；不能据此视为程序校验通过。']),
  ].filter(Boolean).join('\n\n')
  return {
    text,
    meta: {
      schema: 'PLC Source',
      program: {
        category: 'plc',
        language,
        programName: programNames[0] || '',
        programNames: uniqueStrings(programNames).slice(0, 30),
        varCount,
        varNames,
        commentCount,
        lineCount: lines.length,
        instructionCounts: Object.fromEntries(sortedCounts(instructions).slice(0, 20)),
      },
    },
    confidence: ext === 'plcproj' ? 'medium' : 'high',
  }
}


const GCODE_HELP = {
  G0: '快速定位', G1: '直线插补', G2: '顺时针圆弧', G3: '逆时针圆弧',
  G17: 'XY 平面', G18: 'ZX 平面', G19: 'YZ 平面',
  G20: '英寸单位', G21: '公制单位', G28: '返回参考点', G40: '取消刀补', G41: '左刀补', G42: '右刀补',
  G43: '刀具长度补偿', G54: '工件坐标系 1', G55: '工件坐标系 2', G56: '工件坐标系 3', G57: '工件坐标系 4',
  G58: '工件坐标系 5', G59: '工件坐标系 6', G73: '高速啄钻循环', G74: '左旋攻丝循环', G76: '精镗循环',
  G80: '取消固定循环', G81: '钻孔循环', G82: '带停顿钻孔循环', G83: '啄钻循环', G84: '攻丝循环',
  G85: '镗孔循环', G86: '镗孔循环', G87: '背镗循环', G88: '镗孔循环', G89: '镗孔循环',
  G90: '绝对坐标', G91: '增量坐标', G94: '每分钟进给', G95: '每转进给', G96: '恒线速', G97: '恒转速',
  G98: '返回初始平面', G99: '返回 R 平面',
  M0: '程序暂停', M1: '可选暂停', M2: '程序结束', M3: '主轴正转', M4: '主轴反转', M5: '主轴停止',
  M6: '换刀', M7: '切削液开', M8: '切削液开', M9: '切削液关', M30: '程序结束并复位', M98: '调用子程序', M99: '子程序返回',
}

function gcodeHelp(code) {
  return GCODE_HELP[code] || ''
}

function topCountText(map, limit) {
  return sortedCounts(map).slice(0, limit || 20).map(([key, count]) => key + ' × ' + count).join('、')
}

function extractCncProgram(file, ext) {
  const source = readUtf8(file)
  const lineCount = source.split(/\r?\n/).length
  const special = ext === 'apt' || ext === 'cls' || ext === 'nci' || ext === 'pst' || ext === 'cps'
  if (special) {
    const keywordCounts = new Map()
    for (const match of source.matchAll(/\b([A-Z][A-Z0-9_]+)\s*\//g)) addToCount(keywordCounts, match[1])
    const language = ext === 'apt' ? 'APT 源程序' : ext === 'cls' || ext === 'nci' ? 'CL 刀位数据' : 'CNC 后处理器'
    const text = [
      blockText('CNC 刀位/后处理文件概况', [
        '- 文件类型：' + language + '（' + ext + '）',
        '- 行数：' + lineCount,
        keywordCounts.size ? '- 指令词：' + topCountText(keywordCounts, 30) : '',
        '- 文件正文见下方。',
      ].filter(Boolean)),
      blockText('CNC 刀位文件正文', [clip(source, 300000)]),
      blockText('解析边界', ['APT/CL 刀位数据只做文本与指令词统计，未做刀路几何仿真或过切检查。']),
    ].join('\n\n')
    return {
      text,
      meta: { schema: 'CNC Toolpath Text', program: { category: 'cnc', language, programName: '', lineCount, keywordCounts: Object.fromEntries(sortedCounts(keywordCounts).slice(0, 30)) } },
      confidence: 'medium',
    }
  }
  const comments = []
  for (const match of source.matchAll(/\(([^()]*)\)/g)) {
    const value = match[1].trim()
    if (value && comments.length < 80) comments.push(value)
  }
  for (const line of source.split(/\r?\n/)) {
    const at = line.indexOf(';')
    if (at >= 0) {
      const value = line.slice(at + 1).trim()
      if (value && comments.length < 120) comments.push(value)
    }
  }
  const codeOnly = source.replace(/\([^()]*\)/g, ' ').replace(/;.*$/gm, ' ')
  const gCounts = new Map()
  const mCounts = new Map()
  const tSet = new Set()
  const sSet = new Set()
  const fSet = new Set()
  for (const match of codeOnly.matchAll(/\bG\s*0*(\d+(?:\.\d+)?)/gi)) addToCount(gCounts, 'G' + match[1])
  for (const match of codeOnly.matchAll(/\bM\s*0*(\d+)/gi)) addToCount(mCounts, 'M' + match[1])
  for (const match of codeOnly.matchAll(/\bT\s*0*(\d+)/gi)) tSet.add('T' + match[1])
  for (const match of codeOnly.matchAll(/\bS\s*(\d+(?:\.\d+)?)/gi)) sSet.add(match[1])
  for (const match of codeOnly.matchAll(/\bF\s*(\d+(?:\.\d+)?)/gi)) fSet.add(match[1])
  const gKeys = Array.from(gCounts.keys())
  const workOffsets = gKeys.filter((code) => {
    const number = Number(code.slice(1))
    return (number >= 54 && number <= 59) || code === 'G54.1'
  })
  const cycles = gKeys.filter((code) => {
    const number = Number(code.slice(1))
    return number === 73 || number === 74 || number === 76 || (number >= 81 && number <= 89)
  })
  const programNumber = (/^\s*[Oo](\d{2,})/m.exec(source) || [])[1] || ''
  const programName = (/^\s*%_N_([^\r\n]+?)_(?:MPF|SPF)/m.exec(source) || [])[1] || (/^\s*BEGIN PGM\s+(\S+)/mi.exec(source) || [])[1] || ''
  const unitLine = gKeys.includes('G21') ? '公制（G21）' : (gKeys.includes('G20') ? '英寸（G20）' : '')
  const modeLine = gKeys.includes('G90') ? '绝对坐标（G90）' : (gKeys.includes('G91') ? '增量坐标（G91）' : '')
  const motion = ['G0', 'G1', 'G2', 'G3'].filter((code) => gCounts.has(code)).map((code) => code + ' ' + gcodeHelp(code) + ' × ' + gCounts.get(code)).join('、')
  const coordLineCount = codeOnly.split(/\r?\n/).filter((line) => /[XYZ][+-]?\d/.test(line)).length
  const language = ext === 'hnc' ? '海德汉对话式' : (ext === 'mpf' || ext === 'spf') ? 'Siemens Sinumerik' : 'CNC G 代码'
  const l = [
    '- 文件类型：' + language + '（' + ext + '）',
    programName ? '- 程序名：' + programName : '',
    programNumber ? '- 程序号：' + programNumber : '',
    '- 行数：' + lineCount + '；含坐标行的块：' + coordLineCount,
    tSet.size ? '- 刀具：' + Array.from(tSet).join('、') : '',
    sSet.size ? '- 主轴转速 S：' + Array.from(sSet).slice(0, 50).join('、') : '',
    fSet.size ? '- 进给速度 F：' + Array.from(fSet).slice(0, 50).join('、') : '',
    workOffsets.length ? '- 工件坐标系：' + workOffsets.map((code) => code + (gcodeHelp(code) ? ' ' + gcodeHelp(code) : '')).join('、') : '',
    unitLine ? '- 单位：' + unitLine : '',
    modeLine ? '- 坐标模式：' + modeLine : '',
    motion ? '- 运动插补：' + motion : '',
    cycles.length ? '- 固定循环：' + cycles.map((code) => code + (gcodeHelp(code) ? ' ' + gcodeHelp(code) : '') + ' × ' + gCounts.get(code)).join('、') : '',
    gCounts.size ? '- G 代码分布：' + Array.from(gCounts.entries()).sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1))).slice(0, 40).map(([key, count]) => key + ' × ' + count).join('、') : '',
    mCounts.size ? '- M 代码分布：' + topCountText(mCounts, 20) : '',
    comments.length ? '- 注释摘要：' + uniqueStrings(comments).slice(0, 30).map((item) => clip(item, 120)).join('；') : '',
  ].filter(Boolean)
  const text = [
    blockText('CNC 程序概况', l),
    blockText('CNC 程序正文', [clip(source, 300000)]),
    blockText('解析边界', ['CNC 程序基于文本统计（G/M/T/S/F 代码、刀具与坐标）；不能替代上机前的程序仿真与碰撞检查。']),
  ].join('\n\n')
  const meta = {
    schema: 'CNC Program',
    units: gKeys.includes('G21') ? 'mm' : (gKeys.includes('G20') ? 'inch' : undefined),
    program: {
      category: 'cnc',
      language,
      programName,
      programNumber,
      lineCount,
      coordinateLineCount: coordLineCount,
      tools: Array.from(tSet).slice(0, 200),
      spindleSpeeds: Array.from(sSet).slice(0, 100),
      feedRates: Array.from(fSet).slice(0, 100),
      workOffsets,
      cycles,
      gCodeCounts: Object.fromEntries(gCounts),
      mCodeCounts: Object.fromEntries(mCounts),
      comments: uniqueStrings(comments).slice(0, 100),
      coordinateMode: gKeys.includes('G91') ? 'incremental' : (gKeys.includes('G90') ? 'absolute' : ''),
      unitsCode: gKeys.includes('G21') ? 'mm' : (gKeys.includes('G20') ? 'inch' : ''),
    },
  }
  return { text, meta, confidence: special ? 'medium' : 'high' }
}


function extractRockwellL5x(file) {
  const source = readUtf8(file)
  const pickName = (pattern) => Array.from(source.matchAll(pattern)).map((match) => match[1]).filter(Boolean)
  const controllers = pickName(/<Controller\b[^>]*\bName="([^"]+)"/gi)
  const programs = pickName(/<Program\b[^>]*\bName="([^"]+)"/gi)
  const routines = pickName(/<Routine\b[^>]*\bName="([^"]+)"/gi)
  const tags = pickName(/<Tag\b[^>]*\bName="([^"]+)"/gi)
  const text = [
    blockText('PLC L5X 概况', [
      '- 文件类型：Rockwell L5X 导出（l5x）',
      controllers.length ? '- 控制器：' + controllers.slice(0, 20).join('、') : '',
      programs.length ? '- 程序：' + programs.slice(0, 50).join('、') : '',
      routines.length ? '- 例程：' + routines.slice(0, 100).join('、') : '',
      '- 标签：' + tags.length + ' 个' + (tags.length ? '（' + tags.slice(0, 120).join('、') + '）' : ''),
      '- 原文行数：' + source.split(/\r?\n/).length,
    ].filter(Boolean)),
    blockText('PLC L5X 正文', [clip(source, 300000)]),
    blockText('解析边界', ['L5X 只读取 XML 标签名与文本，未在 Studio 5000 中编译或验证逻辑。']),
  ].join('\n\n')
  return {
    text,
    meta: {
      schema: 'Rockwell L5X',
      program: {
        category: 'plc', language: 'Rockwell L5X', programName: programs[0] || (controllers[0] || ''),
        controllers, programs, routines, tags: tags.slice(0, 500), tagCount: tags.length,
      },
    },
    confidence: 'high',
  }
}

function extract(file, ext) {
  const key = String(ext || '').toLowerCase()
  if (!PCB_FORMATS[key] && !PROGRAM_FORMATS[key]) return null
  if (key === 'kicad_pcb') return extractKicadPcb(file)
  if (key === 'kicad_sch') return extractKicadSchematic(file)
  if (key === 'kicad_pro') return extractKicadProject(file)
  if (key === 'kicad_sym') return extractKicadSymbolLib(file)
  if (key === 'kicad_mod') return extractKicadFootprint(file)
  if (key === 'kicad_wks' || key === 'kicad_dru' || key === 'kicad_prl') return extractKicadAux(file, key)
  if (key === 'eprj3') return extractEdaProject(file)
  if (key === 'esch2' || key === 'epcb2' || key === 'epan2') return extractEdaContainer(file, key)
  if (key === 'gbrjob') return extractGbrJob(file)
  if (key === 'drl' || key === 'drill' || key === 'xln' || key === 'exc' || key === 'ncd') return extractExcellon(file)
  if (key === 'dsn') return extractSpecctraDsn(file)
  if (key === 'ses') return extractSpecctraSes(file)
  if (key === 'cvg' || key === 'ipc2581') return extractIpc2581(file, key)
  if (key === 'net') return extractNetlist(file, key)
  if (key === 'brd' || key === 'sch' || key === 'lbr') return extractEagleOrXml(file, key)
  if (BINARY_PCB_EXTENSIONS.has(key)) return extractBinaryProject(file, key)
  if (key === 'plc') return extractPlcProject(file)
  if (key === 'l5x') return extractRockwellL5x(file)
  if (key === 'rss') return extractBinaryProject(file, key)
  if (PLC_FORMATS[key]) return extractPlcText(file, key)
  if (CNC_FORMATS[key]) return extractCncProgram(file, key)
  if (PCB_FORMATS[key]) return extractGerber(file)
  return null
}

module.exports = {
  PCB_FORMATS,
  PLC_FORMATS,
  CNC_FORMATS,
  PROGRAM_FORMATS,
  BINARY_PCB_EXTENSIONS,
  formatLabel,
  extract,
  parseSexpr,
}
