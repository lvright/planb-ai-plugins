import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { atom, atoms, child, children, parseSexpr } from './sexpr.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'
import { comparePins } from './schematic-nets.js'

const MAX_FILE = 32 * 1024 * 1024
const digest = (text) => createHash('sha256').update(text).digest('hex')
const validValue = (value) => typeof value === 'string' && value.trim() && value.length <= 128 && !/[\u0000-\u001f\u007f]|\$\{/.test(value)

// 只记录顶层实例的属性位置。库符号、图形文本和嵌套属性即使同名也不参与替换。
function instances(source, board) {
  const offset = source.startsWith('\ufeff') ? 1 : 0
  const spans = new WeakMap()
  const root = parseSexpr(source, (name, items, start, end) => {
    if (items.length === 2 && (name === 'property' || name === 'fp_text')) spans.set(items, [start + offset, end + offset])
  })
  const libraryFootprints = new Map()
  if (!board) {
    for (const symbol of children(child(root, 'lib_symbols'), 'symbol')) {
      const libId = String(atom(symbol, 0) || '').trim()
      const footprint = children(symbol, 'property').find((p) => atom(p, 0) === 'Footprint')
      if (libId && footprint && String(atom(footprint, 1) || '').trim()) libraryFootprints.set(libId, String(atom(footprint, 1)).trim())
    }
  }
  const entries = new Map()
  for (const node of children(root, board ? 'footprint' : 'symbol')) {
    const fields = (name) => children(node, 'property').filter((p) => atom(p, 0) === name)
      .concat(board ? children(node, 'fp_text').filter((p) => atom(p, 0) === name.toLowerCase()) : [])
    const refs = fields('Reference'), values = fields('Value'), packages = fields('Footprint')
    const ref = String(atom(refs[0], 1) ?? '').trim()
    if (ref.startsWith('#')) continue
    const value = atom(values[0], 1)
    const libId = board ? '' : String(atom(child(node, 'lib_id'), 0) || '').trim()
    const footprint = board ? atom(node, 0) : (String(atom(packages[0], 1) || '').trim() || libraryFootprints.get(libId) || '')
    const instancePaths = children(child(node, 'instances'), 'project').flatMap((project) => children(project, 'path'))
    const paths = children(node, 'path')
    const sheet = atom(child(root, 'uuid'), 0)
    const mirroredRef = board && refs.length === 2 && refs[0].name !== refs[1].name && atom(refs[1], 1) === ref
    const ambiguous = (!mirroredRef && refs.length !== 1) || values.length !== 1 || (!board && packages.length !== 1) ||
      paths.length > 1 || (paths.length && !atom(paths[0], 0)) || children(node, 'instances').length > 1 ||
      (!board && (child(root, 'symbol_instances') || children(node, 'uuid').length > 1 || instancePaths.length > 1 ||
        instancePaths.some((p) => atom(child(p, 'reference'), 0) !== ref || atom(p, 0) !== '/' + sheet))) ||
      atoms(child(node, 'attr')).includes('board_only') || atom(child(node, 'on_board'), 0) === 'no'
    const entry = { value, footprint, ambiguous, span: spans.get(values[0]?.items),
      path: atom(paths[0], 0), sheet: atom(instancePaths[0], 0), uuid: atom(child(node, 'uuid'), 0) }
    if (!entries.has(ref)) entries.set(ref, [])
    entries.get(ref).push(entry)
  }
  return entries
}

function compare(sch, pcb, model) {
  const symbols = new Map(model.schematic.symbols.map((s) => [s.ref, s]))
  const footprints = new Map(model.pcb.footprints.map((f) => [f.ref, f]))
  const rows = []
  const unique = new Set()
  for (const ref of new Set([...sch.keys(), ...pcb.keys()])) {
    const a = sch.get(ref)?.[0], b = pcb.get(ref)?.[0]
    let issue = ''
    if (!ref || ref.includes('?')) issue = '位号未标注'
    else if (sch.get(ref)?.length > 1 || pcb.get(ref)?.length > 1) issue = '重复位号或多单元器件'
    else if (!a || !b) issue = a ? 'PCB 缺少器件' : '原理图缺少器件'
    else if (a.ambiguous || b.ambiguous || !a.span || !b.span || !symbols.get(ref)?.valueEditable ||
      symbols.get(ref)?.value !== a.value || footprints.get(ref)?.value !== b.value) issue = '实例或属性无法唯一确认'
    else if (b.path && (!a.uuid || (b.path !== '/' + a.uuid && (!a.sheet || b.path !== a.sheet + '/' + a.uuid)))) issue = '实例标识不符'
    else if (!a.footprint || !b.footprint || a.footprint !== b.footprint) issue = '封装缺失或不一致'
    else {
      unique.add(ref)
      if (!validValue(a.value) || !validValue(b.value)) issue = '数值为空、过长或含变量'
    }
    rows.push({ ref, schematic: a?.value, board: b?.value, schematicFootprint: a?.footprint,
      boardFootprint: b?.footprint, issue, editable: !issue && a.value !== b.value })
  }
  rows.sort((a, b) => Number(b.editable) - Number(a.editable) || a.ref.localeCompare(b.ref, 'en', { numeric: true }))
  return { rows, ...comparePins(model, unique) }
}

function replaceValues(text, edits) {
  const output = []
  let offset = 0
  for (const { span: [start, end], value } of edits.sort((a, b) => a.span[0] - b.span[0])) {
    output.push(text.slice(offset, start), JSON.stringify(value))
    offset = end
  }
  const updated = output.join('') + text.slice(offset)
  if (Buffer.byteLength(updated) > MAX_FILE) throw new Error('更新后文件超过 32 MB。')
  return updated
}

function projectFiles(project) {
  const files = new Map()
  for (const entry of fs.readdirSync(project.dir, { withFileTypes: true })) {
    const ext = path.extname(entry.name).toLowerCase()
    if (!['.kicad_pro', '.kicad_dru', '.kicad_pcb', '.kicad_sch'].includes(ext) ||
      entry.name.slice(0, -ext.length).toLowerCase() !== project.name.toLowerCase()) continue
    const file = path.join(project.dir, entry.name)
    if (files.has(ext) || !entry.isFile() || fs.statSync(file).size > MAX_FILE) throw new Error('请检查同名工程文件是否重复、过大或为链接。')
    files.set(ext, file)
  }
  return files
}

export function projectSync(input, model, options) {
  const { project } = model
  const files = projectFiles(project)
  if (!project.schematicRevision || !project.boardRevision || input.path !== project.boardFile ||
    files.get('.kicad_pcb') !== project.boardFile || files.get('.kicad_sch') !== project.schematicFiles[0]) {
    throw new Error('核对需要同名的完整 PCB 和单页原理图，请检查工程结构。')
  }
  const read = (ext, revision, expected) => {
    const bytes = fs.readFileSync(files.get(ext))
    if (revision !== expected || digest(bytes) !== revision) throw new Error('源文件已变化或编码异常，请重新解析工程。')
    return bytes.toString('utf8')
  }
  let board = read('.kicad_pcb', input.boardRevision, project.boardRevision)
  let schematic = read('.kicad_sch', input.schematicRevision, project.schematicRevision)
  const sch = instances(schematic, false), pcb = instances(board, true)
  const report = compare(sch, pcb, model)
  if (input.preview === true) return { report }
  const { direction, refs } = input
  if (input.preview !== false || !['toBoard', 'toSchematic'].includes(direction) || !Array.isArray(refs) ||
    !refs.length || refs.length > 128 || new Set(refs).size !== refs.length) throw new Error('请指定同步方向并选择 1 至 128 个不同位号。')
  const allowed = new Set(report.rows.filter((row) => row.editable).map((row) => row.ref))
  const toBoard = direction === 'toBoard'
  const edits = refs.map((ref) => {
    if (!allowed.has(ref)) throw new Error('存在不可同步的位号，请重新核对差异。')
    return { ref, span: (toBoard ? pcb : sch).get(ref)[0].span, value: (toBoard ? sch : pcb).get(ref)[0].value }
  })
  if (toBoard) board = replaceValues(board, edits)
  else schematic = replaceValues(schematic, edits)
  const dir = fs.mkdtempSync(path.join(project.dir, 'sync-'))
  try {
    for (const [ext, file] of files) {
      const dest = path.join(dir, path.basename(file))
      if (ext === '.kicad_pcb' || ext === '.kicad_sch') fs.writeFileSync(dest, ext === '.kicad_pcb' ? board : schematic, { flag: 'wx' })
      else fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL)
    }
    const copy = loadProjectModel(resolveProjectTarget(dir, path.join(dir, path.basename(project.boardFile))), options)
    const values = new Map((toBoard ? copy.pcb.footprints : copy.schematic.symbols).map((item) => [item.ref, item.value]))
    if (copy.project.boardRevision !== digest(board) || copy.project.schematicRevision !== digest(schematic) ||
        edits.some(({ ref, value }) => values.get(ref) !== value)) throw new Error('同步副本回读失败，请检查工程。')
    read('.kicad_pcb', input.boardRevision, project.boardRevision)
    read('.kicad_sch', input.schematicRevision, project.schematicRevision)
    return { model: copy }
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}
