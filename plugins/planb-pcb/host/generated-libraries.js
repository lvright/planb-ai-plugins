import fs from 'node:fs'
import path from 'node:path'
import { atom, child, children, nodes, parseSexpr } from './sexpr.js'

const symbolFile = '工程符号.kicad_sym'
const footprintDir = '工程封装.pretty'
const symbolName = 'iUniva'
const footprintName = 'tscircuit'
// 同一代原理图和独立符号库使用不同的格式版本。沿用原理图日期会让原生检查拒绝整库。
const symbolVersions = new Map([[20250114, 20241209], [20260306, 20251024]])
const maxModules = 512
const maxSymbolBytes = 8 * 1024 * 1024
const maxModuleBytes = 2 * 1024 * 1024
const maxTotalBytes = 24 * 1024 * 1024
const moduleName = /^[a-z0-9_+.-]{1,160}$/i
const stat = (file) => fs.lstatSync(file, { throwIfNoEntry: false })

// 不解释工程内任意表的 URI，也不让工程库覆盖用户的全局标准库。
function libraryTable(kind, name, relativePath) {
  return '(' + kind + '_lib_table\n\t(version 7)\n\t(lib (name "' + name + '") (type "KiCad") (uri "${KIPRJMOD}/' +
    relativePath + '") (options "") (descr "iUniva 工程本地库"))\n)\n'
}
const tables = new Map([
  ['sym-lib-table', libraryTable('sym', symbolName, symbolFile)],
  ['fp-lib-table', libraryTable('fp', footprintName, footprintDir)],
])

function plainSize(file, limit) {
  const info = stat(file)
  if (!info?.isFile() || info.nlink !== 1 || info.size < 1 || info.size > limit) throw new Error('工程库文件缺失、超出大小限制或不是普通文件。')
  return info.size
}

export function generatedLibraryFiles(dir) {
  try {
    const root = path.resolve(dir)
    if (!stat(root)?.isDirectory()) return []
    const files = []
    for (const [name, template] of tables) {
      const file = path.join(root, name)
      if (plainSize(file, 1024) !== Buffer.byteLength(template) || fs.readFileSync(file, 'utf8') !== template) return []
      files.push(file)
    }
    const sym = path.join(root, symbolFile), folder = path.join(root, footprintDir)
    if (!stat(folder)?.isDirectory()) return []
    let bytes = plainSize(sym, maxSymbolBytes)
    const symbolText = fs.readFileSync(sym, 'utf8')
    if (!symbolText.startsWith('(kicad_symbol_lib\n\t(version ') || !symbolText.includes('\n\t(generator "iUniva")\n')) return []
    files.push(sym)
    const handle = fs.opendirSync(folder)
    const modules = []
    try {
      for (let entry; (entry = handle.readSync());) {
        if (entry.name === '.DS_Store') continue
        const base = entry.name.slice(0, -'.kicad_mod'.length)
        if (!entry.name.endsWith('.kicad_mod') || !moduleName.test(base) || modules.length >= maxModules) return []
        const file = path.join(folder, entry.name)
        bytes += plainSize(file, maxModuleBytes)
        if (bytes > maxTotalBytes) return []
        const moduleText = fs.readFileSync(file, 'utf8')
        const expectedHeader = new RegExp('^\\(footprint\\s+"' + base.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&') + '"\\s*\\n\\s*\\(version ')
        if (!expectedHeader.test(moduleText) || !moduleText.includes('\n\t(generator "iUniva")\n')) return []
        modules.push(file)
      }
    } finally {
      handle.closeSync()
    }
    return modules.length ? files.concat(modules.sort()) : []
  } catch {
    return []
  }
}

// 只修改有明确语义的节点，原始引号、转义、图元、网络和标识符保留在工程文件中。
function source(file, expected) {
  plainSize(file, 32 * 1024 * 1024)
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  const ranges = new WeakMap(), atoms = new WeakMap()
  const root = parseSexpr(text, (name, items, start, end) => {
    if (!atoms.has(items)) atoms.set(items, [])
    atoms.get(items).push({ start, end })
  }, (node, start, end) => ranges.set(node, { start, end }))
  const version = atom(child(root, 'version'), 0)
  if (root.name !== expected || !Number.isInteger(version)) throw new Error('工程格式或版本不正确，请重新生成。')
  const replace = (node, value, index = 0) => ({ ...atoms.get(node.items)[index], value: JSON.stringify(value) })
  const remove = (node) => ({ ...ranges.get(node), value: '' })
  const rewrite = (node, edits) => {
    const { start, end } = ranges.get(node)
    const result = []
    let offset = start
    for (const edit of edits.sort((a, b) => a.start - b.start)) {
      if (edit.start < offset || edit.end > end) throw new Error('工程库内容重叠，请重新生成。')
      result.push(text.slice(offset, edit.start), edit.value)
      offset = edit.end
    }
    return result.join('') + text.slice(offset, end)
  }
  return { root, version, ranges, remove, replace, rewrite }
}

function symbolLibrary(sch) {
  const version = symbolVersions.get(sch.version)
  if (!version) throw new Error('尚未确认原理图格式 ' + sch.version + ' 对应的符号库版本，请检查生成器和原生工具版本。')
  const definitions = children(child(sch.root, 'lib_symbols'), 'symbol')
  const names = new Map(), used = new Set(), library = [], edits = []
  for (const def of definitions) {
    const id = String(atom(def, 0) || '')
    const name = id.slice(id.lastIndexOf(':') + 1)
    if (!name || used.has(name.toLowerCase())) throw new Error('工程内符号名称为空或重名，无法唯一对应符号库。')
    names.set(id, symbolName + ':' + name)
    used.add(name.toLowerCase())
    edits.push(sch.replace(def, names.get(id)))
    library.push(sch.rewrite(def, [sch.replace(def, name)]))
  }
  if (!library.length) throw new Error('原理图没有内嵌符号，无法创建工程符号库。')
  for (const symbol of children(sch.root, 'symbol')) {
    const lib = child(symbol, 'lib_id')
    const id = atom(lib, 0)
    if (!names.has(id)) throw new Error('原理图内未找到符号定义。' + id)
    edits.push(sch.replace(lib, names.get(id)))
  }
  const data = '(kicad_symbol_lib\n\t(version ' + version + ')\n\t(generator "iUniva")\n' + library.join('\n') + '\n)\n'
  return { data, schematic: sch.rewrite(sch.root, edits) + '\n', count: library.length }
}

function footprintLibrary(pcb) {
  const modules = new Map(), caseNames = new Set()
  const ignore = new Set(['uuid', 'at', 'locked', 'path', 'sheetname', 'sheetfile', 'model'])
  for (const fp of children(pcb.root, 'footprint')) {
    const id = String(atom(fp, 0) || '')
    const name = id.slice(footprintName.length + 1)
    if (!id.startsWith(footprintName + ':') || !moduleName.test(name)) throw new Error('生成封装的库名或文件名无效。' + id)
    if (modules.has(name)) continue
    if (caseNames.has(name.toLowerCase())) throw new Error('存在仅大小写不同的同名封装。' + name)
    caseNames.add(name.toLowerCase())
    const head = pcb.replace(fp, name)
    head.value += '\n\t(version ' + pcb.version + ')\n\t(generator "iUniva")'
    const edits = [head]
    const angle = Number(atom(child(fp, 'at'), 2)) || 0
    for (const node of nodes(fp)) {
      if (ignore.has(node.name)) {
        edits.push(pcb.remove(node))
        continue
      }
      if (node.name === 'property') {
        const label = atom(node, 0)
        if (label === 'Reference') edits.push(pcb.replace(node, 'REF**', 1))
        else if (label === 'Value') edits.push(pcb.replace(node, name, 1))
      }
      for (const field of nodes(node)) {
        if (['uuid', 'net', 'pinfunction', 'pintype'].includes(field.name)) edits.push(pcb.remove(field))
      }
      // 焊盘在板文件里使用绝对角度，库中以封装原点为基准，不能把贴片机的放置角写回库。
      if (angle && node.name === 'pad') {
        const at = child(node, 'at')
        const local = (Number(atom(at, 2)) || 0) - angle
        edits.push({ ...pcb.ranges.get(at), value: '(at ' + atom(at, 0) + ' ' + atom(at, 1) + ' ' + local + ')' })
      }
    }
    modules.set(name, pcb.rewrite(fp, edits) + '\n')
  }
  if (!modules.size || modules.size > maxModules) throw new Error('工程封装为空或数量超出限制。')
  return modules
}

export function prepareGeneratedLibraries(boardFile, schematicFile) {
  const dir = path.dirname(path.resolve(boardFile))
  if (path.dirname(path.resolve(schematicFile)) !== dir || !stat(dir)?.isDirectory()) throw new Error('工程库仅可写入同一工程目录。')
  const folder = path.join(dir, footprintDir)
  const symbols = symbolLibrary(source(schematicFile, 'kicad_sch'))
  const modules = footprintLibrary(source(boardFile, 'kicad_pcb'))
  const contents = new Map([...tables, [symbolFile, symbols.data]])
  for (const [name, data] of modules) contents.set(path.join(footprintDir, name + '.kicad_mod'), data)
  if (stat(folder) || [...contents.keys()].some((file) => stat(path.join(dir, file)))) {
    throw new Error('工程目录中已有库或库表，为保留原文件，请重新生成到新工程。')
  }
  fs.mkdirSync(folder)
  const created = []
  try {
    for (const [file, data] of contents) {
      const target = path.join(dir, file)
      fs.writeFileSync(target, data, { flag: 'wx' })
      created.push(target)
    }
    const files = generatedLibraryFiles(dir)
    if (files.length !== contents.size) throw new Error('生成的工程库文件不全或超出大小限制。')
    fs.writeFileSync(schematicFile, symbols.schematic)
    return { symbols: symbols.count, footprints: modules.size, files }
  } catch (error) {
    for (const file of created) fs.rmSync(file, { force: true })
    fs.rmdirSync(folder)
    throw error
  }
}
