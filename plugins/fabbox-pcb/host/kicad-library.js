/**
 * 立创元件 → KiCad 封装库：
 *
 * 把本地器件库里缓存的 EasyEDA 封装数据（packageDetail.dataStr）转成标准 .kicad_mod，
 * 输出到 <本地器件库>/kicad/parts-kicad.pretty/。坐标按 EasyEDA 的 10mil 单位换算成毫米，
 * 只保留焊盘、丝印线、外框（其它装饰层不导出），供 KiCad / 立创EDA 导入使用。
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { getPart, listParts, libraryDir } from './parts.js'

const UNIT = 0.254
const LAYER_TOP = 'F.Cu'
const LAYER_BOTTOM = 'B.Cu'
const LAYER_SILK_TOP = 3
const LAYER_SILK_BOTTOM = 4

function outputDir() {
  return path.join(libraryDir(), 'kicad', 'parts-kicad.pretty')
}

function sanitize(value) {
  return String(value || '').replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '') || 'part'
}

function number(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function round(value) {
  return Math.round(value * 1000) / 1000
}

function toMm(dx, dy) {
  return [round(dx * UNIT), round(-dy * UNIT)]
}

/** 解析 EasyEDA 封装 dataStr，输出 KiCad footprint 文本。 */
export function convertEasyedaFootprint(part) {
  const packageDetail = part && part.easyeda && part.easyeda.raw && part.easyeda.raw.result && part.easyeda.raw.result.packageDetail
  const dataStr = packageDetail && packageDetail.dataStr
  if (!dataStr || !Array.isArray(dataStr.shape)) return null
  const head = dataStr.head || {}
  const originX = number(head.x)
  const originY = number(head.y)
  const bbox = dataStr.BBox || { x: 0, y: 0, width: 0, height: 0 }
  const footprintName = sanitize(part.lcsc + '_' + (part.package || head.c_para && head.c_para.package || 'part'))
  const lines = []
  lines.push('(footprint "' + footprintName + '"')
  lines.push('  (version 20240108)')
  lines.push('  (generator "fabbox")')
  lines.push('  (layer "F.Cu")')
  lines.push('  (descr "Imported from LCSC/EasyEDA ' + part.lcsc + ' ' + (part.name || '') + '")')
  lines.push('  (tags "lcsc easyeda imported")')
  lines.push('  (property "Reference" "REF**" (at 0 ' + round(-bbox.height * UNIT / 2 - 1) + ' 0) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))')
  lines.push('  (property "Value" ' + JSON.stringify(part.name || part.package || part.lcsc) + ' (at 0 ' + round(bbox.height * UNIT / 2 + 1) + ' 0) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))')
  let pads = 0
  let silkLines = 0
  for (const raw of dataStr.shape) {
    const text = String(raw || '')
    if (text.startsWith('PAD~')) {
      const fields = text.split('~')
      const shape = String(fields[1] || 'RECT').toUpperCase()
      const x = number(fields[2]) - originX
      const y = number(fields[3]) - originY
      const width = number(fields[4]) * UNIT
      const height = number(fields[5]) * UNIT
      const rotation = number(fields[6])
      const pin = String(fields[8] || String(pads + 1)).trim() || String(pads + 1)
      if (!(width > 0) || !(height > 0)) continue
      const [mx, my] = toMm(x, y)
      let padShape = 'rect'
      let size = round(width) + ' ' + round(height)
      if (shape === 'CIRCLE') {
        padShape = 'circle'
        size = round(width) + ' ' + round(width)
      } else if (shape === 'OVAL') {
        padShape = 'oval'
      }
      lines.push('  (pad ' + JSON.stringify(pin) + ' smd ' + padShape + ' (at ' + mx + ' ' + my + (rotation ? ' ' + rotation : '') + ') (size ' + size + ') (layers "F.Cu" "F.Paste" "F.Mask"))')
      pads += 1
    } else if (text.startsWith('TRACK~')) {
      const fields = text.split('~')
      const width = number(fields[1]) * UNIT
      const layer = Number(fields[2])
      // EasyEDA 的 TRACK 在层号后有一个空字段，坐标从下一个非空字段开始。
      const pointField = fields.slice(3).find((field) => /^[\d.\s-]+$/.test(String(field || '').trim()) && String(field || '').trim().includes(' '))
      const points = String(pointField || '').trim().split(/\s+/).map(Number)
      const silkLayer = layer === LAYER_SILK_TOP ? 'F.SilkS' : layer === LAYER_SILK_BOTTOM ? 'B.SilkS' : ''
      if (!silkLayer || !(width > 0) || points.length < 4) continue
      for (let index = 0; index + 3 < points.length; index += 2) {
        const [x1, y1] = toMm(points[index] - originX, points[index + 1] - originY)
        const [x2, y2] = toMm(points[index + 2] - originX, points[index + 3] - originY)
        lines.push('  (fp_line (start ' + x1 + ' ' + y1 + ') (end ' + x2 + ' ' + y2 + ') (stroke (width ' + round(width) + ') (type solid)) (layer "' + silkLayer + '"))')
        silkLines += 1
      }
    }
  }
  if (!pads) return null
  const [left, top] = toMm(bbox.x - originX - 0.5, bbox.y - originY - 0.5)
  const [right, bottom] = toMm(bbox.x - originX + bbox.width + 0.5, bbox.y - originY + bbox.height + 0.5)
  lines.push('  (fp_rect (start ' + left + ' ' + top + ') (end ' + right + ' ' + bottom + ') (stroke (width 0.05) (type default)) (fill none) (layer "F.CrtYd"))')
  lines.push(')')
  return { name: footprintName, text: lines.join('\n') + '\n', pads, silkLines }
}

/** 导出指定料号（或全部本地库）的 KiCad 封装。 */
export function exportFootprints(ids) {
  const requested = Array.isArray(ids) && ids.length ? ids.map((id) => String(id).trim().toUpperCase()) : null
  const parts = requested ? requested.map((id) => getPart(id)).filter(Boolean) : listParts()
  if (!parts.length) throw new Error('本地器件库为空，请先用 pcb_part_import 导入料号。')
  const dir = outputDir()
  fs.mkdirSync(dir, { recursive: true })
  const exported = []
  const skipped = []
  for (const part of parts) {
    try {
      const converted = convertEasyedaFootprint(part)
      if (!converted) { skipped.push({ lcsc: part.lcsc, reason: '没有可用的 EasyEDA 封装数据' }); continue }
      const file = path.join(dir, converted.name + '.kicad_mod')
      fs.writeFileSync(file, converted.text)
      exported.push({ lcsc: part.lcsc, file, pads: converted.pads, silkLines: converted.silkLines, name: converted.name })
    } catch (error) {
      skipped.push({ lcsc: part.lcsc, reason: error && error.message ? error.message : String(error) })
    }
  }
  return { dir, exported, skipped }
}


/** 解析 EasyEDA 原理图符号（docType 2），输出 KiCad 符号定义（简化版：矩形/圆 + 引脚）。 */
export function convertEasyedaSymbol(part) {
  const raw = part && part.easyeda && part.easyeda.raw && part.easyeda.raw.result
  const dataStr = raw && raw.dataStr
  if (!dataStr || !Array.isArray(dataStr.shape)) return null
  const head = dataStr.head || {}
  const para = head.c_para || {}
  const originX = number(head.x)
  const originY = number(head.y)
  const pins = []
  const rects = []
  const circles = []
  for (const rawShape of dataStr.shape) {
    const text = String(rawShape || '')
    if (text.startsWith('P~')) {
      const fields = text.split('~')
      const pinNumber = String(fields[3] || '').trim()
      const x = number(fields[4]) - originX
      const y = number(fields[5]) - originY
      const rotation = number(fields[6])
      const segments = text.split('^^')
      const drawing = segments.find((segment) => /M\s/.test(segment)) || ''
      const lengthMatch = drawing.match(/[hv](-?[\d.]+)/i)
      const length = lengthMatch ? Math.abs(Number(lengthMatch[1])) : 10
      pins.push({ number: pinNumber || String(pins.length + 1), x, y, rotation, length: Math.max(1, length) })
    } else if (text.startsWith('R~')) {
      const fields = text.split('~')
      const x = number(fields[1]) - originX
      const y = number(fields[2]) - originY
      const width = number(fields[5])
      const height = number(fields[6])
      if (width > 0 && height > 0) rects.push({ x, y, width, height })
    } else if (text.startsWith('C~')) {
      const fields = text.split('~')
      const x = number(fields[1]) - originX
      const y = number(fields[2]) - originY
      const radius = number(fields[3])
      if (radius > 0) circles.push({ x, y, radius })
    }
  }
  if (!pins.length) return null
  const xs = [...pins.map((pin) => pin.x), ...rects.flatMap((rect) => [rect.x, rect.x + rect.width])]
  const ys = [...pins.map((pin) => pin.y), ...rects.flatMap((rect) => [rect.y, rect.y + rect.height])]
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2
  const name = sanitize(part.lcsc)
  const reference = sanitize(String(para.pre || 'U').replace(/\?/g, '')) || 'U'
  const value = String(para.Value || para.name || part.name || part.lcsc)
  const footprint = sanitize(part.lcsc + '_' + (part.package || para.package || 'part'))
  const toX = (raw) => round((raw - centerX) * UNIT)
  const toY = (raw) => round((raw - centerY) * UNIT)
  const lines = []
  lines.push('  (symbol "' + name + '"')
  lines.push('    (pin_names (offset 1.016))')
  lines.push('    (in_bom yes)')
  lines.push('    (on_board yes)')
  lines.push('    (property "Reference" ' + JSON.stringify(reference) + ' (at 0 ' + round((Math.max(...ys) - centerY) * UNIT + 2.54) + ' 0) (effects (font (size 1.27 1.27)) (justify left)))')
  lines.push('    (property "Value" ' + JSON.stringify(value) + ' (at 0 ' + round((Math.min(...ys) - centerY) * UNIT - 2.54) + ' 0) (effects (font (size 1.27 1.27)) (justify left)))')
  lines.push('    (property "Footprint" ' + JSON.stringify(footprint) + ' (at 0 0 0) (effects (font (size 1.27 1.27)) hide))')
  lines.push('    (property "LCSC" ' + JSON.stringify(part.lcsc) + ' (at 0 0 0) (effects (font (size 1.27 1.27)) hide))')
  lines.push('    (property "Manufacturer" ' + JSON.stringify(part.manufacturer || para.Manufacturer || '') + ' (at 0 0 0) (effects (font (size 1.27 1.27)) hide))')
  if (rects.length || circles.length) {
    lines.push('    (symbol "' + name + '_0_1"')
    for (const rect of rects) {
      lines.push('      (rectangle (start ' + toX(rect.x) + ' ' + toY(rect.y + rect.height) + ') (end ' + toX(rect.x + rect.width) + ' ' + toY(rect.y) + ') (stroke (width 0.254) (type default)) (fill (type none)))')
    }
    for (const circle of circles) {
      lines.push('      (circle (center ' + toX(circle.x) + ' ' + toY(circle.y) + ') (radius ' + round(circle.radius * UNIT) + ') (stroke (width 0.254) (type default)) (fill (type none)))')
    }
    lines.push('    )')
  }
  lines.push('    (symbol "' + name + '_1_1"')
  for (const pin of pins) {
    const angle = (180 - pin.rotation + 360) % 360
    lines.push('      (pin passive line (at ' + toX(pin.x) + ' ' + toY(pin.y) + ' ' + angle + ') (length ' + round(pin.length * UNIT) + ') (name "~" (effects (font (size 1.27 1.27)))) (number ' + JSON.stringify(pin.number) + ' (effects (font (size 1.27 1.27)))))')
  }
  lines.push('    )')
  lines.push('  )')
  return { name, text: lines.join('\n') + '\n', pins: pins.length, rects: rects.length, value, reference, footprint }
}

/** 把本地库器件导出为 KiCad 符号库（.kicad_sym）。 */
export function exportSymbolLibrary(ids) {
  const requested = Array.isArray(ids) && ids.length ? ids.map((id) => String(id).trim().toUpperCase()) : null
  const parts = requested ? requested.map((id) => getPart(id)).filter(Boolean) : listParts()
  if (!parts.length) throw new Error('本地器件库为空，请先用 pcb_part_import 导入料号。')
  const dir = path.join(libraryDir(), 'kicad')
  fs.mkdirSync(dir, { recursive: true })
  const symbols = []
  const skipped = []
  for (const part of parts) {
    try {
      const converted = convertEasyedaSymbol(part)
      if (!converted) { skipped.push({ lcsc: part.lcsc, reason: '没有可用的 EasyEDA 符号数据' }); continue }
      symbols.push({ lcsc: part.lcsc, name: converted.name, pins: converted.pins })
    } catch (error) {
      skipped.push({ lcsc: part.lcsc, reason: error && error.message ? error.message : String(error) })
    }
  }
  if (!symbols.length) return { file: null, symbols, skipped }
  const lines = ['(kicad_symbol_lib', '  (version 20231120)', '  (generator "fabbox")']
  for (const symbol of symbols) {
    const part = parts.find((item) => item.lcsc === symbol.lcsc)
    lines.push(convertEasyedaSymbol(part).text.trimEnd())
  }
  lines.push(')')
  const file = path.join(dir, 'parts-kicad.kicad_sym')
  fs.writeFileSync(file, lines.join('\n') + '\n')
  return { file, symbols, skipped }
}

export { outputDir }