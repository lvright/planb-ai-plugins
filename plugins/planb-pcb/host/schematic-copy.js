import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { nativeRevision } from './native-erc.js'
import { atom, children, parseSexpr } from './sexpr.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'

const key = (p) => p.x + ',' + p.y
const xy = (p) => p.x + ' ' + p.y
const MAX_FILE = 32 * 1024 * 1024

function checkedPoint(point) {
  if (![point?.x, point?.y].every((v) => Number.isFinite(v) && Math.abs(v) <= 10000 && Number(v.toFixed(6)) === v)) {
    throw new Error('原理图坐标无效，请重新选择落点。')
  }
  return point
}

function checkedText(value) {
  if (typeof value !== 'string' || value.length > 128 || !value.trim() || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new Error('请填写不超过 128 字的单行内容。')
  }
  return value.trim()
}

// 仅替换顶层实例的原子值，保留未识别记录、库定义、注释属性、内部标识及原有格式。
function changeValues(text, values, symbols) {
  if (!values.length) return text
  const ranges = new WeakMap()
  const root = parseSexpr(text, (name, items, start, end) => {
    if (name === 'property' && items.length === 2 && items[0] === 'Value') ranges.set(items, { start, end })
  })
  const edits = []
  const seen = new Set()
  const instances = children(root, 'symbol')
  for (const change of values) {
    const ref = change?.ref
    const matches = symbols.filter((s) => s.ref === ref)
    if (seen.has(ref) || matches.length !== 1 || !matches[0].valueEditable) throw new Error('器件位号缺失、重复或数值不可编辑。')
    const value = checkedText(change.value)
    const props = children(instances[symbols.indexOf(matches[0])], 'property').filter((p) => atom(p, 0) === 'Value')
    const range = props.length === 1 && ranges.get(props[0].items)
    if (!range || matches[0].value === value) throw new Error('器件数值未变化或原属性不唯一。')
    seen.add(ref)
    edits.push({ ...range, value: JSON.stringify(value) })
  }
  const chunks = []
  let offset = 0
  for (const edit of edits.sort((a, b) => a.start - b.start)) {
    chunks.push(text.slice(offset, edit.start), edit.value)
    offset = edit.end
  }
  return chunks.join('') + text.slice(offset)
}

function wiring(schematic, wires, labels) {
  const anchors = new Set()
  const blocked = new Set(schematic.noConnects.map(key))
  const names = new Map()
  const edges = []
  const records = []
  const parent = new Map()
  function root(id) {
    let top = id
    while (parent.has(top)) top = parent.get(top)
    if (id !== top) parent.set(id, top)
    return top
  }
  const join = (a, b) => {
    const start = root(key(a)), end = root(key(b))
    if (start !== end) parent.set(end, start)
  }
  const addName = (p, text) => {
    const id = root(key(p))
    if (!names.has(id)) names.set(id, new Set())
    names.get(id).add(text)
  }
  for (const item of schematic.items) {
    if (item.t === 'pin' || item.t === 'junction') anchors.add(key(item))
    if (item.layer !== 'sch-wire' || item.t !== 'line') continue
    const a = { x: item.x1, y: item.y1 }, b = { x: item.x2, y: item.y2 }
    anchors.add(key(a))
    anchors.add(key(b))
    join(a, b)
    edges.push([a, b])
  }
  const originalLabels = schematic.items.filter((i) => i.t === 'label')
  for (const label of originalLabels) addName(label, label.text)
  for (const symbol of schematic.symbols) if (symbol.ref.startsWith('#PWR')) addName(symbol, symbol.value)
  const checkAnchor = (p) => {
    const id = key(checkedPoint(p))
    if (blocked.has(id)) throw new Error('该端点带未连接标记，请另选端点。')
    if (!anchors.has(id)) throw new Error('端点须吸附到可见引脚、节点或已有导线端点。')
  }
  let count = 0
  for (const points of wires) {
    if (!Array.isArray(points) || points.length < 2 || points.length > 128) throw new Error('每条导线需要 2 至 128 个点。')
    checkAnchor(points[0])
    checkAnchor(points.at(-1))
    const a = root(key(points[0])), b = root(key(points.at(-1)))
    if (a === b) throw new Error('两个端点已有导线相连。')
    const merged = new Set([...(names.get(a) || []), ...(names.get(b) || [])])
    if (merged.size > 1) throw new Error('导线两端的网络标签冲突，请核对连接。')
    if ((count += points.length - 1) > 512 || (edges.length + anchors.size) * count > 4e6) throw new Error('本次布线超出核对预算，请减少线段。')
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = checkedPoint(points[i])
      const axis = p.x === q.x ? 'y' : 'x'
      const other = axis === 'x' ? 'y' : 'x'
      if (p[other] !== q[other] || key(p) === key(q)) throw new Error('导线须水平或垂直，折点不能重合。')
      const lo = Math.min(p[axis], q[axis]), hi = Math.max(p[axis], q[axis])
      for (const [s, t] of edges) {
        if (s[other] === p[other] && t[other] === p[other] && Math.max(s[axis], t[axis]) > lo && Math.min(s[axis], t[axis]) < hi) {
          throw new Error('导线重叠，请调整折点。')
        }
        if (i < points.length - 1 && s[axis] === q[axis] && t[axis] === q[axis] && (s[other] - q[other]) * (t[other] - q[other]) <= 0) {
          throw new Error('折点落在已有导线上，请移开或选用端点。')
        }
      }
      for (const id of anchors) {
        const [x, y] = id.split(',').map(Number)
        const anchor = { x, y }
        if (anchor[other] === p[other] && anchor[axis] > lo && anchor[axis] < hi) throw new Error('路径经过其他端点，请调整折点。')
      }
      if (i < points.length - 1 && anchors.has(key(q))) throw new Error('折点与已有端点重合，请拆分导线。')
      edges.push([p, q])
      anchors.add(key(q))
      join(p, q)
      records.push('(wire (pts (xy ' + xy(p) + ') (xy ' + xy(q) + ')) (stroke (width 0) (type default)) (uuid "' + randomUUID() + '"))')
    }
    names.set(root(key(points[0])), merged)
  }
  const occupied = new Set(originalLabels.map(key))
  for (const label of labels) {
    checkAnchor(label)
    const text = checkedText(label.text)
    if (/[\s{}[\]]/.test(text)) throw new Error('局部网络标签不支持空白、变量或总线语法。')
    if (occupied.has(key(label))) throw new Error('该端点已有网络标签。')
    const named = names.get(root(key(label)))
    if (named?.size && !named.has(text)) throw new Error('已有网络标签与新名称冲突。')
    addName(label, text)
    occupied.add(key(label))
    records.push('(label ' + JSON.stringify(text) + ' (at ' + xy(label) + ' 0) (effects (font (size 1.27 1.27)) (justify left bottom)) (uuid "' + randomUUID() + '"))')
  }
  return { records, count }
}

function editPage(source, schematic, input) {
  const { wires, labels, values } = input
  if (![wires, labels, values].every((list) => Array.isArray(list) && list.length <= 128) || !(wires.length + labels.length + values.length)) {
    throw new Error('需要至少一项修改，每类操作最多 128 项。')
  }
  const { records, count } = wiring(schematic, wires, labels)
  const bom = source.startsWith('\ufeff') ? '\ufeff' : ''
  const text = bom + changeValues(source.slice(bom.length), values, schematic.symbols)
  const close = text.lastIndexOf(')')
  const updated = text.slice(0, close) + records.map((r) => '\n  ' + r).join('') + '\n' + text.slice(close)
  if (Buffer.byteLength(updated) > MAX_FILE) throw new Error('原理图超过 32 MB，请拆分图纸。')
  return { updated, count }
}

function saveSheets(input, model, options) {
  const { project, schematicPages } = model
  if (!project.nativeRevision || input.nativeRevision !== project.nativeRevision ||
      input.path !== project.schematicRoot || !schematicPages || !Array.isArray(input.pages) ||
      !input.pages.length || input.pages.length > schematicPages.length) throw new Error('工程版本或图纸选择已失效，请重新解析。')
  const changes = new Map()
  for (const edit of input.pages) {
    const page = schematicPages.find((p) => p.relative === edit?.relative)
    if (!page?.editable || changes.has(page.file)) throw new Error('不允许修改只读、重复或未引用的图纸。')
    const source = fs.readFileSync(page.file, 'utf8')
    if (createHash('sha256').update(source).digest('hex') !== page.hash) throw new Error('原理图已变化，请重新解析。')
    changes.set(page.file, editPage(source, page.schematic, edit).updated)
  }
  const dest = fs.mkdtempSync(path.join(project.dir, 'schematic-'))
  try {
    const hashes = new Map()
    const rules = project.schematicRoot.replace(/\.kicad_sch$/i, '.kicad_dru')
    for (const file of [...project.schematicFiles, project.boardFile, project.proFile, fs.existsSync(rules) ? rules : null].filter(Boolean)) {
      const rel = path.relative(project.dir, file)
      const entry = fs.lstatSync(file)
      if (!entry.isFile() || entry.size > MAX_FILE || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw new Error('关联文件异常，请检查路径和大小。')
      const target = path.join(dest, rel)
      const data = changes.get(file) ?? fs.readFileSync(file)
      hashes.set(rel, createHash('sha256').update(data).digest('hex'))
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.writeFileSync(target, data, { flag: 'wx' })
    }
    const copy = loadProjectModel(resolveProjectTarget(dest, path.basename(project.schematicRoot)), options)
    if (!copy.project.nativeRevision || nativeRevision(project) !== project.nativeRevision ||
      copy.schematicPages?.length !== schematicPages.length || copy.project.boardRevision !== project.boardRevision ||
      copy.schematicPages.some((p) => hashes.get(path.relative(dest, p.file)) !== p.hash)) throw new Error('原工程已变化或副本回读失败，请重新解析。')
    return copy
  } catch (error) {
    fs.rmSync(dest, { recursive: true, force: true })
    throw error
  }
}

export function schematicCopy(input, model, options) {
  if (input.pages !== undefined) return saveSheets(input, model, options)
  const { project, schematic } = model
  const file = project.schematicFiles[0]
  if (!project.schematicRevision || input.path !== file || !fs.lstatSync(file).isFile()) throw new Error('单页原理图才可编辑，请检查图纸和工程结构。')
  const source = fs.readFileSync(file, 'utf8')
  if (input.revision !== project.schematicRevision || input.revision !== createHash('sha256').update(source).digest('hex')) {
    throw new Error('源原理图已变化，请重新解析。')
  }
  const { updated, count } = editPage(source, schematic, input)
  const { labels, values } = input
  const related = fs.readdirSync(project.dir, { withFileTypes: true }).filter((entry) => {
    const ext = path.extname(entry.name)
    return /^\.(kicad_pro|kicad_pcb|kicad_dru)$/i.test(ext) && entry.name.slice(0, -ext.length).toLowerCase() === project.name.toLowerCase()
  })
  if (related.length > 3 || related.some((e) => !e.isFile() || fs.statSync(path.join(project.dir, e.name)).size > MAX_FILE)) throw new Error('关联文件过大、重复或为链接，无法安全另存。')
  const dest = fs.mkdtempSync(path.join(project.dir, 'schematic-'))
  try {
    const target = path.join(dest, path.basename(file))
    for (const entry of related) fs.copyFileSync(path.join(project.dir, entry.name), path.join(dest, entry.name), fs.constants.COPYFILE_EXCL)
    fs.writeFileSync(target, updated, { flag: 'wx' })
    const copy = loadProjectModel(resolveProjectTarget(dest, target), options)
    const tally = (s, kind) => s.items.filter((i) => i.layer === kind || i.t === kind).length
    if (!copy.project.schematicRevision || copy.project.boardRevision !== project.boardRevision ||
        tally(copy.schematic, 'sch-wire') !== tally(schematic, 'sch-wire') + count ||
        tally(copy.schematic, 'label') !== tally(schematic, 'label') + labels.length ||
        values.some((edit) => !copy.schematic.symbols.some((s) => s.ref === edit.ref && s.value === edit.value.trim()))) {
      throw new Error('原理图副本回读校验失败。')
    }
    return copy
  } catch (error) {
    fs.rmSync(dest, { recursive: true, force: true })
    throw error
  }
}
