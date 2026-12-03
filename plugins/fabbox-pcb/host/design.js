/**
 * PCB 工程骨架生成：把对话里的参数化方案（板框/层数/器件/分区/网络）变成
 * 可预览的布局数据，再交给 kicad-write 序列化成原生工程文件。
 *
 * 这里是纯函数：不读文件、不发请求，便于验收脚本直接断言。
 */

export const MAX_COMPONENTS = 200
export const MAX_BOARD_MM = 1200
export const DEFAULT_THICKNESS = 1.6

const PACKAGES = new Set(['passive', 'ic', 'hole'])

/** 每种占位封装的物理尺寸（mm）：body 是丝印外框，pads 是焊盘几何。 */
export const PACKAGE_GEOMETRY = {
  passive: { body: { w: 2.6, h: 1.6 }, clear: 3.2 },
  ic: { body: { w: 5.4, h: 5.4 }, clear: 6.4 },
  hole: { body: { w: 0, h: 0 }, clear: 0 },
}

function num(value, fallback) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 4) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function safeName(value, fallback) {
  const text = str(value).normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

function refPrefixFor(packageId, value) {
  if (packageId === 'ic') return 'U'
  const text = String(value || '').toUpperCase()
  if (/^R/.test(text) || text.includes('RES')) return 'R'
  if (/^C/.test(text) || text.includes('CAP')) return 'C'
  if (/^L/.test(text) || text.includes('IND')) return 'L'
  if (/^D/.test(text) || text.includes('DIODE')) return 'D'
  return 'U'
}

/** 由占位封装类型推导焊盘：位置是封装局部坐标（未旋转），供 PCB 与原理图共用引脚数。 */
export function padsOf(component) {
  const packageId = component.package || 'passive'
  if (packageId === 'hole') return []
  if (packageId === 'ic') {
    const pins = clamp(Math.round(num(component.pins, 8)), 2, 64)
    const left = Math.ceil(pins / 2)
    const right = pins - left
    const rows = Math.max(left, right)
    const height = (rows - 1) * 1.0
    const pads = []
    for (let index = 0; index < left; index++) {
      pads.push({ number: String(index + 1), x: -2.2, y: round(-height / 2 + index * 1.0), w: 1.0, h: 0.6, shape: 'roundrect' })
    }
    for (let index = 0; index < right; index++) {
      pads.push({ number: String(left + index + 1), x: 2.2, y: round(-height / 2 + index * 1.0), w: 1.0, h: 0.6, shape: 'roundrect' })
    }
    return pads
  }
  return [
    { number: '1', x: -1.0, y: 0, w: 1.2, h: 1.4, shape: 'roundrect' },
    { number: '2', x: 1.0, y: 0, w: 1.2, h: 1.4, shape: 'roundrect' },
  ]
}

function bodySizeOf(component) {
  const packageId = component.package || 'passive'
  if (packageId === 'ic') {
    const pads = padsOf(component)
    const rows = Math.max(1, Math.ceil(pads.length / 2))
    return { w: 4.2, h: Math.max(3.2, (rows - 1) * 1.0 + 1.6) }
  }
  return { w: 2.6, h: 1.6 }
}

function componentBBox(component) {
  const body = bodySizeOf(component)
  const clear = PACKAGE_GEOMETRY[component.package || 'passive'].clear
  return { w: Math.max(body.w, clear), h: Math.max(body.h, clear) }
}

/** 自动布局：按网格铺在板框内并避开分区文字区域；不会覆盖用户显式坐标。 */
function autoPlace(component, index, total, board, blocks) {
  const margin = 8
  const usableW = Math.max(10, board.width - margin * 2)
  const usableH = Math.max(10, board.height - margin * 2)
  const columns = clamp(Math.ceil(Math.sqrt(total)), 1, 10)
  const rows = Math.ceil(total / columns)
  const cellW = usableW / columns
  const cellH = usableH / rows
  const x = margin + (index % columns + 0.5) * cellW
  const y = margin + (Math.floor(index / columns) + 0.5) * cellH
  const size = componentBBox(component)
  const placed = {
    x: round(clamp(x, margin + size.w / 2, board.width - margin - size.w / 2)),
    y: round(clamp(y, margin + size.h / 2, board.height - margin - size.h / 2)),
  }
  // 落在分区框文字带里时下移一点，避免与标题重叠。
  for (const block of blocks) {
    if (placed.x > block.x && placed.x < block.x + block.w && placed.y > block.y && placed.y < block.y + block.h) {
      placed.y = round(clamp(block.y + block.h + size.h / 2 + 1, block.y, board.height - margin))
    }
  }
  return placed
}

/**
 * 规范化并校验生成参数；显式坐标越界时抛错，自动布局只保证在板框内。
 * @param {Record<string, unknown>} input 工具参数
 * @returns 规范化后的设计数据（含 board/components/nets/blocks/mountingHoles）
 */
export function normalizeDesign(input) {
  const source = input && typeof input === 'object' ? input : {}
  const width = num(source.width, 0)
  const height = num(source.height, 0)
  if (!(width >= 10 && width <= MAX_BOARD_MM)) throw new Error('板宽 width 必须在 10–' + MAX_BOARD_MM + ' mm 之间。')
  if (!(height >= 10 && height <= MAX_BOARD_MM)) throw new Error('板高 height 必须在 10–' + MAX_BOARD_MM + ' mm 之间。')
  const layers = Math.round(num(source.layers, 2))
  if (![2, 4, 6].includes(layers)) throw new Error('layers 只支持 2 / 4 / 6。')
  const thickness = num(source.thickness, DEFAULT_THICKNESS)
  if (!(thickness >= 0.4 && thickness <= 3.2)) throw new Error('板厚 thickness 必须在 0.4–3.2 mm 之间。')
  const name = safeName(source.name, 'pcb-design')
  const title = str(source.title, name)

  const rawComponents = Array.isArray(source.components) ? source.components : []
  if (!rawComponents.length) throw new Error('components 不能为空：至少给一个器件（ref/value/package）。')
  if (rawComponents.length > MAX_COMPONENTS) throw new Error('器件数超过上限 ' + MAX_COMPONENTS + '。')

  const blocks = (Array.isArray(source.blocks) ? source.blocks : [])
    .map((block, index) => ({
      name: str(block && block.name, 'BLOCK ' + (index + 1)),
      x: num(block && block.x, NaN),
      y: num(block && block.y, NaN),
      w: num(block && block.w, NaN),
      h: num(block && block.h, NaN),
    }))
    .filter((block) => Number.isFinite(block.x) && Number.isFinite(block.y) && block.w > 0 && block.h > 0)

  const seenRefs = new Set()
  const components = []
  rawComponents.forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const packageId = PACKAGES.has(item.package) ? item.package : 'passive'
    let ref = str(item.ref)
    if (!ref) {
      let counter = index + 1
      const prefix = refPrefixFor(packageId, item.value)
      ref = prefix + counter
      while (seenRefs.has(ref)) ref = prefix + (++counter)
    }
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(ref)) throw new Error('器件位号不合法：' + ref)
    if (seenRefs.has(ref)) throw new Error('器件位号重复：' + ref)
    seenRefs.add(ref)
    const pins = packageId === 'ic' ? clamp(Math.round(num(item.pins, 8)), 2, 64) : packageId === 'passive' ? 2 : 0
    if (pins > 64) throw new Error('单器件引脚数上限 64：' + ref)
    components.push({
      ref,
      value: str(item.value, packageId === 'ic' ? 'IC' : packageId === 'hole' ? 'HOLE' : 'R'),
      package: packageId,
      pins,
      footprint: str(item.footprint, '') || defaultFootprint(packageId, pins),
      side: item.side === 'bottom' ? 'bottom' : 'top',
      rotation: num(item.rotation, 0),
      block: str(item.block, ''),
      x: Number.isFinite(num(item.x, NaN)) ? num(item.x, 0) : null,
      y: Number.isFinite(num(item.y, NaN)) ? num(item.y, 0) : null,
    })
  })

  const board = { width: round(width), height: round(height), layers, thickness: round(thickness) }
  const placedComponents = components.map((component, index) => {
    if (component.x !== null && component.y !== null) {
      const size = componentBBox(component)
      if (component.x - size.w / 2 < 0 || component.y - size.h / 2 < 0 || component.x + size.w / 2 > board.width || component.y + size.h / 2 > board.height) {
        throw new Error('器件 ' + component.ref + ' 的坐标超出板框（' + component.x + ',' + component.y + '）。')
      }
      return { ...component }
    }
    const spot = autoPlace(component, index, components.length, board, blocks)
    return { ...component, x: spot.x, y: spot.y }
  })

  const mountingHoles = (Array.isArray(source.mountingHoles) ? source.mountingHoles : []).map((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const drill = num(item.drill, 3.2)
    const hole = {
      ref: str(item.ref, 'H' + (index + 1)),
      x: num(item.x, NaN),
      y: num(item.y, NaN),
      drill: round(clamp(drill, 1.0, 8.0), 2),
      size: round(clamp(drill, 1.0, 8.0) + 2.0, 2),
    }
    if (!Number.isFinite(hole.x) || !Number.isFinite(hole.y)) throw new Error('安装孔 ' + hole.ref + ' 需要 x/y 坐标。')
    if (hole.x < 0 || hole.y < 0 || hole.x > board.width || hole.y > board.height) throw new Error('安装孔 ' + hole.ref + ' 超出板框。')
    return hole
  })

  // 引脚到网络的映射：显式 nets 优先；没给网络的焊盘自动生成单端网络，便于预览网络表与检查。
  const pinKey = (ref, pin) => ref + '.' + pin
  const netOfPin = new Map()
  const nets = []
  const declared = Array.isArray(source.nets) ? source.nets : []
  for (const raw of declared) {
    const item = raw && typeof raw === 'object' ? raw : {}
    const netName = str(item.name)
    const pins = Array.isArray(item.pins) ? item.pins.map((pin) => str(pin)).filter(Boolean) : []
    if (!netName || !pins.length) continue
    const net = { name: netName, pins: [] }
    for (const pin of pins) {
      if (!/^[A-Za-z][A-Za-z0-9_]*\.\d+$/.test(pin)) throw new Error('网络引脚格式应为 REF.PIN：' + pin)
      const key = pin
      if (netOfPin.has(key)) throw new Error('引脚 ' + pin + ' 被多个网络声明。')
      netOfPin.set(key, netName)
      net.pins.push(pin)
    }
    nets.push(net)
  }
  for (const component of placedComponents) {
    for (const pad of padsOf(component)) {
      const key = pinKey(component.ref, pad.number)
      if (!netOfPin.has(key)) {
        const autoName = 'Net-(' + component.ref + '-Pad' + pad.number + ')'
        netOfPin.set(key, autoName)
      }
    }
  }
  const netNames = []
  for (const netName of netOfPin.values()) if (!netNames.includes(netName)) netNames.push(netName)
  const netIds = new Map(netNames.map((netName, index) => [netName, index + 1]))

  const pads = []
  for (const component of placedComponents) {
    for (const pad of padsOf(component)) {
      const netName = netOfPin.get(pinKey(component.ref, pad.number)) || ''
      pads.push({ ref: component.ref, number: pad.number, net: netName, netId: netIds.get(netName) || 0 })
    }
  }

  return {
    name,
    title,
    board,
    components: placedComponents,
    mountingHoles,
    blocks,
    nets: netNames.map((netName) => ({ name: netName, id: netIds.get(netName) })),
    pinNets: pads,
    notes: str(source.notes, ''),
    warnings: [
      '生成的是工程骨架：占位封装、未布线、原理图未连网络；正式设计需在 EDA 工具里补全封装、连线与规则检查。',
    ],
  }
}

function defaultFootprint(packageId, pins) {
  if (packageId === 'hole') return 'fabbox:MountingHole'
  if (packageId === 'ic') return 'fabbox:IC' + pins
  return 'fabbox:Passive'
}

/** 供工具描述与文档使用的示例参数。 */
export const EXAMPLE_DESIGN = {
  name: 'demo-buck',
  title: 'Demo Buck Converter',
  width: 100,
  height: 80,
  layers: 2,
  thickness: 1.6,
  blocks: [
    { name: 'POWER', x: 8, y: 8, w: 40, h: 28 },
    { name: 'CONTROL', x: 52, y: 8, w: 40, h: 28 },
    { name: 'IO', x: 8, y: 44, w: 84, h: 28 },
  ],
  components: [
    { ref: 'U1', value: 'TPS54331', package: 'ic', pins: 8 },
    { ref: 'C1', value: '10uF', package: 'passive' },
    { ref: 'R1', value: '10k', package: 'passive' },
  ],
  mountingHoles: [
    { ref: 'H1', x: 6, y: 6, drill: 3.2 },
    { ref: 'H2', x: 94, y: 74, drill: 3.2 },
  ],
  nets: [
    { name: 'VIN', pins: ['U1.1', 'C1.1'] },
    { name: 'GND', pins: ['U1.2', 'C1.2', 'R1.2'] },
  ],
}
