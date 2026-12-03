/**
 * 原生工程文件序列化：把 design.js 的规范化布局写成 .kicad_pcb / .kicad_sch / .kicad_pro。
 *
 * 输出遵循 KiCad 9+ 的层编号约定（F.Cu=0、B.Cu=2、内层铜 4/6/…、非铜层用奇数编号），
 * 生成的是可被本插件与 EDA 打开/预览的工程骨架：占位封装、未布线、原理图未连网络。
 */
import crypto from 'node:crypto'
import { padsOf } from './design.js'

const FORMAT_VERSION_PCB = '20260206'
const FORMAT_VERSION_SCH = '20260306'

const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789'

function uuid() {
  const bytes = crypto.randomBytes(16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString('hex')
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20)
}

function fmt(value) {
  const rounded = Math.round(Number(value) * 10000) / 10000
  return String(rounded)
}

function oneLine(parts, indent = 0) {
  return ' '.repeat(indent) + parts
}

function padNumber(pad) {
  return String(pad.number)
}

/** 铜层与层表：2/4/6 层。 */
export function layerTableOf(design) {
  const copper = design.board.layers
  const layers = []
  layers.push({ id: 0, name: 'F.Cu', kind: 'copper' })
  let inner = 0
  for (let index = 0; index < copper - 2; index++) {
    inner += 1
    layers.push({ id: 4 + (inner - 1) * 2, name: 'In' + inner + '.Cu', kind: 'copper' })
  }
  layers.push({ id: 2, name: 'B.Cu', kind: 'copper' })
  const others = [
    [1, 'F.Mask'], [3, 'B.Mask'], [5, 'F.SilkS'], [7, 'B.SilkS'],
    [13, 'F.Paste'], [15, 'B.Paste'], [25, 'Edge.Cuts'],
    [29, 'B.CrtYd'], [31, 'F.CrtYd'], [33, 'B.Fab'], [35, 'F.Fab'],
  ]
  for (const [id, name] of others) layers.push({ id, name, kind: 'other' })
  return layers
}

function pcbLayersBlock(design) {
  const rows = ['  (layers']
  for (const layer of layerTableOf(design)) {
    if (layer.kind === 'copper') rows.push('    (' + layer.id + ' "' + layer.name + '" signal)')
    else rows.push('    (' + layer.id + ' "' + layer.name + '" user)')
  }
  rows.push('  )')
  return rows.join('\n')
}

function padLayersFor(component) {
  const bottom = component.side === 'bottom'
  return bottom ? '"B.Cu" "B.Mask" "B.Paste"' : '"F.Cu" "F.Mask" "F.Paste"'
}

function footprintTexts(component, index) {
  const bottom = component.side === 'bottom'
  const silk = bottom ? 'B.SilkS' : 'F.SilkS'
  const fab = bottom ? 'B.Fab' : 'F.Fab'
  const refY = component.package === 'ic' ? -4.6 : -2.2
  const valueY = component.package === 'ic' ? 4.6 : 2.2
  return [
    '    (property "Reference" "' + component.ref + '" (at 0 ' + fmt(refY) + ' 0) (effects (font (size 1 1) (thickness 0.15))) (layer "' + silk + '") (uuid "' + uuid() + '"))',
    '    (property "Value" "' + escapeText(component.value) + '" (at 0 ' + fmt(valueY) + ' 0) (effects (font (size 1 1) (thickness 0.15))) (layer "' + fab + '") (uuid "' + uuid() + '"))',
  ]
}

function escapeText(text) {
  return String(text || '').replace(/"/g, '\\"')
}

function bodyRect(component) {
  const packageId = component.package
  const bottom = component.side === 'bottom'
  const silk = bottom ? 'B.SilkS' : 'F.SilkS'
  let w = 2.6
  let h = 1.6
  if (packageId === 'ic') {
    const left = Math.ceil(component.pins / 2)
    const rows = Math.max(left, component.pins - left)
    w = 4.2
    h = Math.max(3.2, (rows - 1) * 1.0 + 1.6)
  }
  return [
    '    (fp_rect (start ' + fmt(-w / 2) + ' ' + fmt(-h / 2) + ') (end ' + fmt(w / 2) + ' ' + fmt(h / 2) + ') (stroke (width 0.15) (type solid)) (fill none) (layer "' + silk + '") (uuid "' + uuid() + '"))',
  ]
}

/** 生成 .kicad_pcb 文本。 */
export function serializePcb(design) {
  const board = design.board
  const rows = []
  rows.push('(kicad_pcb (version ' + FORMAT_VERSION_PCB + ') (generator "fabbox") (generator_version "0.1")')
  rows.push('  (general (thickness ' + fmt(board.thickness) + ')) (paper "A4")')
  rows.push('  (title_block (title "' + escapeText(design.title) + '") (rev "A"))')
  rows.push(pcbLayersBlock(design))
  rows.push('  (setup (pad_to_mask_clearance 0))')
  for (const net of design.nets) rows.push('  (net ' + net.id + ' "' + escapeText(net.name) + '")')

  const pinNetOf = new Map(design.pinNets.map((pin) => [pin.ref + '.' + pin.number, pin]))

  for (const component of design.components) {
    const bottom = component.side === 'bottom'
    rows.push('  (footprint "' + escapeText(component.footprint) + '" (layer "' + (bottom ? 'B.Cu' : 'F.Cu') + '") (uuid "' + uuid() + '") (at ' + fmt(component.x) + ' ' + fmt(component.y) + ' ' + fmt(component.rotation) + ')')
    rows.push('    (attr ' + (component.package === 'hole' ? 'through_hole' : 'smd') + ')')
    rows.push(...footprintTexts(component, 0))
    rows.push(...bodyRect(component))
    for (const pad of padsFor(component)) {
      const pin = pinNetOf.get(component.ref + '.' + pad.number)
      const netPart = pin && pin.netId ? ' (net ' + pin.netId + ' "' + escapeText(pin.net) + '")' : ''
      const shape = pad.shape === 'roundrect' ? 'roundrect' : 'circle'
      const extra = pad.shape === 'roundrect' ? ' (roundrect_rratio 0.16)' : ''
      rows.push('    (pad "' + padNumber(pad) + '" smd ' + shape + ' (at ' + fmt(pad.x) + ' ' + fmt(pad.y) + ' 0) (size ' + fmt(pad.w) + ' ' + fmt(pad.h) + ') (layers ' + padLayersFor(component) + ')' + netPart + extra + ' (uuid "' + uuid() + '"))')
    }
    rows.push('  )')
  }

  for (const hole of design.mountingHoles) {
    rows.push('  (footprint "fabbox:MountingHole" (layer "F.Cu") (uuid "' + uuid() + '") (at ' + fmt(hole.x) + ' ' + fmt(hole.y) + ' 0)')
    rows.push('    (attr through_hole)')
    rows.push('    (property "Reference" "' + hole.ref + '" (at 0 -3.6 0) (effects (font (size 1 1) (thickness 0.15))) (layer "F.SilkS") (uuid "' + uuid() + '"))')
    rows.push('    (property "Value" "MountingHole" (at 0 3.6 0) (effects (font (size 1 1) (thickness 0.15))) (layer "F.Fab") (uuid "' + uuid() + '"))')
    rows.push('    (pad "" np_thru_hole circle (at 0 0 0) (size ' + fmt(hole.size) + ' ' + fmt(hole.size) + ') (drill ' + fmt(hole.drill) + ') (layers "*.Cu" "*.Mask") (uuid "' + uuid() + '"))')
    rows.push('  )')
  }

  // 板框
  const corners = [[0, 0], [board.width, 0], [board.width, board.height], [0, board.height], [0, 0]]
  for (let index = 0; index < corners.length - 1; index++) {
    const [x1, y1] = corners[index]
    const [x2, y2] = corners[index + 1]
    rows.push('  (gr_line (start ' + fmt(x1) + ' ' + fmt(y1) + ') (end ' + fmt(x2) + ' ' + fmt(y2) + ') (stroke (width 0.1) (type solid)) (layer "Edge.Cuts") (uuid "' + uuid() + '"))')
  }
  // 分区框图与标题
  for (const block of design.blocks) {
    const pts = [[block.x, block.y], [block.x + block.w, block.y], [block.x + block.w, block.y + block.h], [block.x, block.y + block.h], [block.x, block.y]]
    for (let index = 0; index < pts.length - 1; index++) {
      const [x1, y1] = pts[index]
      const [x2, y2] = pts[index + 1]
      rows.push('  (gr_line (start ' + fmt(x1) + ' ' + fmt(y1) + ') (end ' + fmt(x2) + ' ' + fmt(y2) + ') (stroke (width 0.15) (type dash)) (layer "F.SilkS") (uuid "' + uuid() + '"))')
    }
    rows.push('  (gr_text "' + escapeText(block.name) + '" (at ' + fmt(block.x + 1) + ' ' + fmt(block.y + 2.5) + ' 0) (layer "F.SilkS") (uuid "' + uuid() + '") (effects (font (size 1.5 1.5) (thickness 0.25))))')
  }
  rows.push('  (gr_text "' + escapeText(design.title) + '" (at ' + fmt(board.width / 2) + ' ' + fmt(board.height - 2) + ' 0) (layer "F.SilkS") (uuid "' + uuid() + '") (effects (font (size 2 2) (thickness 0.3))))')
  rows.push(')')
  return rows.join('\n') + '\n'
}

function padsFor(component) {
  return padsOf(component).map((pad) => ({ ...pad, number: Number(pad.number) || pad.number }))
}

function symbolNameFor(component) {
  if (component.package === 'ic') return 'IC' + component.pins
  return 'Passive'
}

function libSymbol(symbolName, component, unit = 0) {
  const isIc = symbolName.startsWith('IC')
  const pins = isIc ? Number(symbolName.slice(2)) : 2
  const rows = []
  rows.push('    (symbol "fabbox:' + symbolName + '"')
  rows.push('      (pin_numbers (hide yes))')
  rows.push('      (pin_names (offset 0.254))')
  rows.push('      (exclude_from_sim no)')
  rows.push('      (in_bom yes)')
  rows.push('      (on_board yes)')
  rows.push('      (property "Reference" "' + (isIc ? 'U' : 'R') + '" (at 0 0 0) (effects (font (size 1.27 1.27))))')
  rows.push('      (property "Value" "' + symbolName + '" (at 0 0 0) (effects (font (size 1.27 1.27))))')
  rows.push('      (property "Footprint" "" (at 0 0 0) (hide yes) (effects (font (size 1.27 1.27))))')
  rows.push('      (symbol "' + symbolName + '_0_1"')
  if (isIc) {
    const left = Math.ceil(pins / 2)
    const count = Math.max(left, pins - left)
    const halfH = Math.max(2.54, (count - 1) * 1.27 + 1.27)
    rows.push('        (rectangle (start -5.08 ' + fmt(halfH) + ') (end 5.08 ' + fmt(-halfH) + ') (stroke (width 0.254) (type default)) (fill (type background)))')
  } else {
    rows.push('        (rectangle (start -1.016 2.54) (end 1.016 -2.54) (stroke (width 0.254) (type default)) (fill (type none)))')
  }
  rows.push('      )')
  rows.push('      (symbol "' + symbolName + '_1_1"')
  if (isIc) {
    const left = Math.ceil(pins / 2)
    const count = Math.max(left, pins - left)
    const step = 1.27
    const top = -((count - 1) * step) / 2
    for (let index = 0; index < left; index++) {
      rows.push('        (pin passive line (at -7.62 ' + fmt(top + index * step) + ' 0) (length 2.54) (name "~" (effects (font (size 1.27 1.27)))) (number "' + (index + 1) + '" (effects (font (size 1.27 1.27)))))')
    }
    for (let index = 0; index < pins - left; index++) {
      rows.push('        (pin passive line (at 7.62 ' + fmt(top + index * step) + ' 180) (length 2.54) (name "~" (effects (font (size 1.27 1.27)))) (number "' + (left + index + 1) + '" (effects (font (size 1.27 1.27)))))')
    }
  } else {
    rows.push('        (pin passive line (at 0 5.08 270) (length 2.54) (name "~" (effects (font (size 1.27 1.27)))) (number "1" (effects (font (size 1.27 1.27)))))')
    rows.push('        (pin passive line (at 0 -5.08 90) (length 2.54) (name "~" (effects (font (size 1.27 1.27)))) (number "2" (effects (font (size 1.27 1.27)))))')
  }
  rows.push('      )')
  rows.push('    )')
  return rows
}

function schematicPlacement(design) {
  const columns = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(design.components.length))))
  return design.components.map((component, index) => {
    const col = index % columns
    const row = Math.floor(index / columns)
    return { component, x: 40 + col * 55, y: 40 + row * 45 }
  })
}

/** 生成 .kicad_sch 文本。 */
export function serializeSch(design) {
  const rootUuid = uuid()
  const rows = []
  rows.push('(kicad_sch')
  rows.push('  (version ' + FORMAT_VERSION_SCH + ')')
  rows.push('  (generator "fabbox")')
  rows.push('  (uuid "' + rootUuid + '")')
  rows.push('  (paper "A4")')
  rows.push('  (title_block (title "' + escapeText(design.title) + '") (rev "A"))')
  rows.push('  (lib_symbols')

  const symbolNames = []
  for (const component of design.components) {
    const symbolName = symbolNameFor(component)
    if (!symbolNames.includes(symbolName)) symbolNames.push(symbolName)
  }
  for (const symbolName of symbolNames) rows.push(...libSymbol(symbolName, null))

  rows.push('  )')

  for (const placed of schematicPlacement(design)) {
    const component = placed.component
    const symbolName = symbolNameFor(component)
    rows.push('  (symbol')
    rows.push('    (lib_id "fabbox:' + symbolName + '")')
    rows.push('    (at ' + fmt(placed.x) + ' ' + fmt(placed.y) + ' 0)')
    rows.push('    (unit 1)')
    rows.push('    (exclude_from_sim no)')
    rows.push('    (in_bom yes)')
    rows.push('    (on_board yes)')
    rows.push('    (dnp no)')
    rows.push('    (uuid "' + uuid() + '")')
    rows.push('    (property "Reference" "' + component.ref + '" (at ' + fmt(placed.x + 8) + ' ' + fmt(placed.y - 2) + ' 0) (effects (font (size 1.27 1.27))))')
    rows.push('    (property "Value" "' + escapeText(component.value) + '" (at ' + fmt(placed.x + 8) + ' ' + fmt(placed.y + 2) + ' 0) (effects (font (size 1.27 1.27))))')
    rows.push('    (property "Footprint" "' + escapeText(component.footprint) + '" (at ' + fmt(placed.x) + ' ' + fmt(placed.y) + ' 0) (hide yes) (effects (font (size 1.27 1.27))))')
    for (const pad of padsFor(component)) rows.push('    (pin "' + pad.number + '" (uuid "' + uuid() + '"))')
    rows.push('    (instances (project "' + escapeText(design.name) + '" (path "/' + rootUuid + '" (reference "' + component.ref + '") (unit 1))))')
    rows.push('  )')
  }
  rows.push('  (sheet_instances (path "/" (page "1")))')
  rows.push(')')
  return rows.join('\n') + '\n'
}

/** 生成 .kicad_pro 文本（JSON）。 */
export function serializePro(design) {
  const layers = layerTableOf(design).filter((layer) => layer.kind === 'copper').map((layer) => layer.name)
  return JSON.stringify({
    meta: { filename: design.name + '.kicad_pro', version: 1 },
    text_variables: { PROJECT_NAME: design.title },
    board: {
      design_settings: {
        stackup: {
          layers: layers.map((name) => ({ name, type: 'copper', thicknessMm: 0.035, source: 'fabbox-generated' })),
        },
      },
    },
    fabbox: { generated: true, generator: 'fabbox-pcb', assumptions: design.warnings || [] },
  }, null, 2) + '\n'
}

export const FORMAT = { FORMAT_VERSION_PCB, FORMAT_VERSION_SCH }