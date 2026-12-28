// 只从指定的封装库和模型库读取文件，按实物焊盘核对安装位置。未知型号保留未匹配状态。
import fs from 'node:fs'
import path from 'node:path'
import { atom, atoms, child, children, parseSexpr } from './sexpr.js'
import { identifyComponent } from './package-identity.js'

const defaultRoot = process.platform === 'darwin' ? '/Applications/KiCad/KiCad.app/Contents/SharedSupport'
  : process.platform === 'win32' ? 'C:/Program Files/KiCad/10.0/share/kicad' : '/usr/share/kicad'
const standard = { footprintDir: path.join(defaultRoot, 'footprints'), modelDir: path.join(defaultRoot, '3dmodels') }
const cache = new Map()
const metric = { '01005': '0402', '0201': '0603', '0402': '1005', '0603': '1608', '0805': '2012',
  '1206': '3216', '1210': '3225', '1812': '4532', '2010': '5025', '2512': '6332' }
const passive = {
  resistor: ['Resistor_SMD', 'R'], capacitor: ['Capacitor_SMD', 'C'], led: ['LED_SMD', 'LED'], fuse: ['Fuse', 'Fuse'],
}

function libraryFile(root, dir, file) {
  if (!path.isAbsolute(root) || [dir, file].some((s) => !/^[A-Za-z0-9][A-Za-z0-9_.,+() -]*$/.test(s) || s.includes('..'))) return null
  const parent = path.join(root, dir)
  const target = path.join(parent, file)
  if (!fs.lstatSync(parent, { throwIfNoEntry: false })?.isDirectory()) return null
  const stat = fs.lstatSync(target, { throwIfNoEntry: false })
  return stat?.isFile() && stat.size > 0 ? { target, stat } : null
}

function vector(model, key, fallback) {
  const entry = child(model, key)
  if (!entry) return [fallback, fallback, fallback]
  return atoms(child(entry, 'xyz'))
}

function readLibraryFootprint(file) {
  const { target, stat } = file
  if (stat.size > 8 * 1024 * 1024) return null
  const saved = cache.get(target)
  if (saved && saved.modified === stat.mtimeMs && saved.size === stat.size) return saved.data
  const source = parseSexpr(fs.readFileSync(target, 'utf8'))
  const models = children(source, 'model')
  if (source.name !== 'footprint' || models.length !== 1) return null
  const model = models[0]
  const match = /^\${(?:KICAD\d+_3DMODEL_DIR|KISYS3DMOD)}\/([^/]+\.3dshapes)\/([^/]+)\.(?:step|stp|wrl)$/i.exec(atom(model, 0))
  if (!match || child(model, 'hide') || atoms(model).includes('hide')) return null
  const offset = vector(model, 'offset', 0), rotate = vector(model, 'rotate', 0), scale = vector(model, 'scale', 1)
  if ([offset, rotate, scale].some((v) => v.length !== 3 || !v.every(Number.isFinite)) || scale.some((v) => v !== 1)) return null
  const pads = []
  for (const entry of children(source, 'pad')) {
    const type = atom(entry, 1)
    const through = type === 'thru_hole' || type === 'np_thru_hole'
    if (!through && !atoms(child(entry, 'layers')).some((layer) => String(layer).endsWith('.Cu'))) continue
    const [x, y, angle = 0] = atoms(child(entry, 'at'))
    const [w, h] = atoms(child(entry, 'size'))
    const drill = atoms(child(entry, 'drill'))
    pads.push({ pin: String(atom(entry, 0) ?? ''), x, y: -y, w, h, angle, through,
      mechanical: type === 'np_thru_hole', drill: drill[0] === 'oval' ? drill[1] : drill[0] || 0 })
  }
  const data = { dir: match[1], file: match[2] + '.step', offset, rotate, pads }
  if (cache.size >= 128) cache.delete(cache.keys().next().value)
  cache.set(target, { modified: stat.mtimeMs, size: stat.size, data })
  return data
}

function candidate(fp, pads, kind) {
  const id = String(fp.libId || '').split(':')
  if (id.length === 2 && !['tscircuit', 'planb'].includes(id[0])) return { lib: id[0], name: id[1] }
  if (id.length > 2) return null
  const name = id.at(-1)
  if (id.length === 1) {
    for (const [pattern, lib] of [[/^(?:TSSOP|SOIC|SSOP|MSOP)-/, 'Package_SO'], [/^(?:L|P|T)?QFP-/, 'Package_QFP'],
      [/^SOT-/, 'Package_TO_SOT_SMD'], [/^R_\d+_/, 'Resistor_SMD'], [/^C_\d+_/, 'Capacitor_SMD']]) {
      if (pattern.test(name)) return { lib, name }
    }
    return null
  }
  const part = name.toLowerCase()
  const size = /^(?:resistor_res|capacitor_cap|led_diode|fuse_)?(\d{4,5})(?:_nonpolarized|_color(?:_\w+)?)?$/.exec(part)?.[1]
  if (passive[kind] && metric[size] && !/polarized(?!.*non)/.test(part.replace('nonpolarized', ''))) {
    const [lib, prefix] = passive[kind]
    return { lib, name: prefix + '_' + size + '_' + metric[size] + 'Metric', tolerance: 0.07,
      swap: kind === 'led' && id[0] === 'tscircuit' && part.startsWith('led_diode') }
  }
  if (/^(?:(?:pin_header_|chip_)?pinrow|test_header)\d+(?:_nopinlabels|_p2\.54mm)?$/.test(part) && pads.length <= 40) {
    return { lib: 'Connector_PinHeader_2.54mm', name: 'PinHeader_1x' + String(pads.length).padStart(2, '0') + '_P2.54mm_Vertical', tolerance: 0.01, sizeTolerance: 0.21 }
  }
  // 生成器极性器件的 1 脚为阳极，而库内二极管与发光二极管的 1 脚为阴极。
  const diode = /^diode_(sma|smb|smc|sod123)$/.exec(part)
  if (diode && id[0] === 'tscircuit') return { lib: 'Diode_SMD', name: 'D_' + diode[1].toUpperCase().replace('SOD123', 'SOD-123'), swap: true }
  const chip = part.replace(/^chip_/, '')
  if (/^(?:sot223|ams1117[-_](?:3_3|5_0))$/.test(chip)) {
    return { lib: 'Package_TO_SOT_SMD', name: pads.some((pad) => String(pad.pin) === '4') ? 'SOT-223' : 'SOT-223-3_TabPin2' }
  }
  const sot = /^sot23(?:_([3568]))?$/.exec(chip)
  if (sot || /^ina180a[1-4]idbvr$/.test(chip)) {
    return { lib: 'Package_TO_SOT_SMD', name: 'SOT-23-' + (sot ? sot[1] || '3' : '5') }
  }
  if (/^(?:ina226|tssop10)$/.test(chip)) return { lib: 'Package_SO', name: 'TSSOP-10_3x3mm_P0.5mm', tolerance: 0.025, sizeTolerance: 0.2 }
  if (/^(?:ch32v003f4p6|tssop20)$/.test(chip)) return { lib: 'Package_SO', name: 'TSSOP-20_4.4x6.5mm_P0.65mm' }
  if (/^(?:tja1050t?|soic8)$/.test(chip)) return { lib: 'Package_SO', name: 'SOIC-8_3.9x4.9mm_P1.27mm' }
  if (chip === 'soic16') return { lib: 'Package_SO', name: 'SOIC-16_3.9x9.9mm_P1.27mm' }
  if (chip === 'qfn24_thermalpad') return { lib: 'Package_DFN_QFN', name: 'QFN-24-1EP_4x4mm_P0.5mm_EP2.7x2.7mm', tolerance: 0.01, sizeTolerance: 0.06 }
  return null
}

function rotate(x, y, angle) {
  const rad = angle * Math.PI / 180
  return [x * Math.cos(rad) - y * Math.sin(rad), x * Math.sin(rad) + y * Math.cos(rad)]
}

function localPads(fp, pads, swap) {
  const side = fp.layer === 'B.Cu' ? -1 : 1
  return pads.map((p) => {
    const [x, y] = rotate(p.x - fp.x, fp.y - p.y, -(fp.angle || 0))
    const pin = String(p.pin ?? '')
    return { pin: swap && /^[12]$/.test(pin) ? String(3 - Number(pin)) : pin, x, y: side * y, w: p.w, h: p.h,
      angle: side * (-(p.angle || 0) - (fp.angle || 0)), through: Boolean(p.through), drill: p.drill || 0, mechanical: p.plated === false }
  })
}

function center(pads) {
  return [pads.reduce((sum, pad) => sum + pad.x, 0) / pads.length, pads.reduce((sum, pad) => sum + pad.y, 0) / pads.length]
}

function fits(target, source, angle, delta, recipe) {
  const [x, y] = rotate(source.x, source.y, angle)
  const tolerance = recipe.tolerance || 0.002
  if (target.through !== source.through || target.mechanical !== source.mechanical ||
      Math.abs(target.drill - source.drill) > 0.01 ||
      Math.hypot(x + delta[0] - target.x, y + delta[1] - target.y) > tolerance) return false
  const turns = (source.angle + angle - target.angle) / 90
  if (Math.abs(turns - Math.round(turns)) > 0.001 && (target.w !== target.h || source.w !== source.h)) return false
  const [w, h] = Math.round(turns) % 2 ? [source.h, source.w] : [source.w, source.h]
  return Math.max(Math.abs(w - target.w), Math.abs(h - target.h)) <= (recipe.sizeTolerance || tolerance * 2)
}

const round = (value) => Number(value.toFixed(5))

function pose(library, target, recipe) {
  if (target.length !== library.pads.length) return null
  const actual = center(target)
  const origin = center(library.pads)
  for (const angle of [0, 90, -90, 180]) {
    const shifted = rotate(...origin, angle)
    const delta = actual.map((v, i) => v - shifted[i])
    const remaining = new Map()
    for (const pad of target) {
      if (!remaining.has(pad.pin)) remaining.set(pad.pin, [])
      remaining.get(pad.pin).push(pad)
    }
    const aligned = library.pads.every((p) => {
      const options = remaining.get(p.pin)
      if (!options?.length) return false
      const index = options.findIndex((t) => fits(t, p, angle, delta, recipe))
      if (index < 0) return false
      options.splice(index, 1)
      return true
    })
    if (!aligned) continue
    const [ox, oy, oz] = library.offset
    const [rx, ry, rz] = library.rotate
    const [x, y] = rotate(ox, oy, angle)
    // 库模型绕 Z 的正角是顺时针。背面翻转和板上角度已由封装实例应用。
    return { path: library.dir + '/' + library.file, offset: [round(x + delta[0]), round(y + delta[1]), oz], rotate: [rx, ry, rz - angle] }
  }
  return null
}

export function matchLibraryModel(fp, pads, dirs = standard) {
  if (!fp || fp.dnp || fp.mechanicalOnly || !Array.isArray(pads) || !pads.length || pads.length > 4096 ||
      ![fp.x, fp.y, fp.angle ?? 0].every(Number.isFinite) || !['F.Cu', 'B.Cu'].includes(fp.layer) ||
      !pads.every((p) => p && [p.x, p.y, p.w, p.h, p.angle ?? 0, p.drill ?? 0].every(Number.isFinite))) return null
  const { kind, issues } = identifyComponent(fp, pads)
  if (issues.length) return null
  const recipe = candidate(fp, pads, kind)
  if (!recipe) return null
  try {
    const file = libraryFile(dirs.footprintDir, recipe.lib + '.pretty', recipe.name + '.kicad_mod')
    const library = file && readLibraryFootprint(file)
    if (!library || !libraryFile(dirs.modelDir, library.dir, library.file)) return null
    return pose(library, localPads(fp, pads, recipe.swap), recipe)
  } catch {
    // 缺失、无法读取及不受支持的封装一律不绑定模型。
    return null
  }
}
