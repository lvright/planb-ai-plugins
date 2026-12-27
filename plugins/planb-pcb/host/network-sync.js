import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { atom, atoms, child, children, nodes, parseSexpr } from './sexpr.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'
import { nativeNetlist, nativeRevision } from './native-erc.js'

const hash = (data) => createHash('sha256').update(data).digest('hex')
const pinKey = (ref, pin) => JSON.stringify([ref, pin])
const copperTypes = new Set(['segment', 'via', 'arc', 'zone'])

// 只排除明确的无引脚钢网开口，缺少图层信息或包含铜层的记录仍须参与核对。
function isPasteAperture(pad) {
  if (atom(pad, 1) !== 'smd' || child(pad, 'drill') || child(pad, 'padstack')) return false
  const layers = children(pad, 'layers')
  return layers.length === 1 && layers[0].items.length > 0 &&
    layers[0].items.every((layer) => layer === 'F.Paste' || layer === 'B.Paste')
}

function boardRecords(text) {
  const spans = new WeakMap()
  const offset = Number(text.startsWith('\ufeff'))
  const root = parseSexpr(text, null, (node, start, end) => spans.set(node, { start: start + offset, end: end + offset }))
  if (root.name !== 'kicad_pcb') throw new Error('请指定有效的 KiCad PCB 文件。')
  const table = new Map()
  const ids = new Map()
  const handled = new Set()
  for (const decl of children(root, 'net')) {
    const [id, name] = atoms(decl)
    if (!Number.isSafeInteger(id) || id < 0 || typeof name !== 'string' || (id === 0) !== (name === '') ||
        decl.items.length !== 2 || ids.has(id) || table.has(name)) throw new Error('PCB 网络声明重复或格式异常。')
    ids.set(id, name)
    table.set(name, { id, decl })
    handled.add(decl)
  }
  const numbered = table.size > 0 || Number(atom(child(root, 'version'), 0)) < 20260000
  function net(owner) {
    const entry = child(owner, 'net')
    const label = child(owner, 'net_name')
    if (children(owner, 'net').length > 1 || children(owner, 'net_name').length > 1 ||
        (label && (owner.name !== 'zone' || label.items.length !== 1))) throw new Error('PCB 网络引用不唯一。')
    if (entry) handled.add(entry)
    if (label) handled.add(label)
    let name = ''
    let style = numbered ? 'both' : 'name'
    if (entry) {
      const [id, value] = atoms(entry)
      if (typeof id === 'string' && entry.items.length === 1) {
        style = 'name'
        name = id
      } else if (Number.isSafeInteger(id) && (ids.has(id) || id === 0) && [1, 2].includes(entry.items.length)) {
        style = value === undefined ? 'id' : 'both'
        name = ids.get(id) || ''
        if (style === 'both' && name !== value) throw new Error('PCB 网络名称与编号不一致。')
      } else throw new Error('PCB 网络引用无效或缺少网络声明。')
    }
    if (label && atom(label, 0) !== name) throw new Error('铺铜网络与网络名不符。')
    return { owner, entry, label, name, style }
  }
  const pads = new Map()
  const parts = new Map()
  const copper = []
  const blockers = []
  for (const fp of children(root, 'footprint')) {
    const refs = [...children(fp, 'property'), ...children(fp, 'fp_text')]
      .filter((field) => String(atom(field, 0)).toLowerCase() === 'reference').map((field) => atom(field, 1))
    const ref = String(refs[0] || '')
    if (!ref || ref.includes('?') || parts.has(ref) || new Set(refs).size !== 1) blockers.push('PCB 位号缺失或重复 ' + ref)
    if (atoms(child(fp, 'attr')).includes('board_only')) blockers.push(ref + ' 为仅在 PCB 上的器件，无法从原理图确认。')
    parts.set(ref, atom(fp, 0))
    for (const pad of children(fp, 'pad')) {
      const pin = String(atom(pad, 0) ?? '')
      const item = net(pad)
      if (!pin && !item.name && (atom(pad, 1) === 'np_thru_hole' || isPasteAperture(pad))) continue
      const key = pinKey(ref, pin)
      if (!pin || pads.has(key)) blockers.push('PCB 焊盘号缺失或重复 ' + ref + '.' + pin)
      pads.set(key, { ...item, ref, pin })
    }
  }
  for (const item of nodes(root)) {
    if (!copperTypes.has(item.name)) continue
    const record = net(item)
    if (!record.name && !child(item, 'keepout')) blockers.push('存在未分配网络的走线、过孔或铺铜，请先在 PCB 编辑器中确认。')
    copper.push(record)
  }
  // 只忽略已识别的网络字段，校验时仍覆盖板上每一条几何记录和非网络属性。
  function geometry(node) {
    if (handled.has(node)) return []
    if (['net', 'net_name', 'net_class', 'add_net'].includes(node.name)) blockers.push('无法安全更新网络引用 ' + node.name)
    return [[node.name, ...node.items.flatMap((item) => typeof item === 'object' ? geometry(item) : [item])]]
  }
  const fingerprint = hash(JSON.stringify(geometry(root)))
  return { root, table, numbered, spans, pads, parts, copper, blockers, fingerprint }
}

function link(map, key, value) {
  if (!map.has(key)) map.set(key, new Set())
  map.get(key).add(value)
}

function plan(board, list) {
  const blockers = [...board.blockers]
  const changes = []
  const targets = new Map()
  const forward = new Map()
  const reverse = new Map()
  const components = new Set()
  for (const part of list.components) {
    components.add(part.ref)
    if (!board.parts.has(part.ref)) blockers.push('PCB 缺少器件 ' + part.ref)
    else if (!part.footprint || part.footprint !== board.parts.get(part.ref)) blockers.push(part.ref + ' 封装缺失或不一致。')
  }
  for (const ref of board.parts.keys()) if (!components.has(ref)) blockers.push('原理图缺少器件 ' + ref)
  for (const { name: to, pins } of list.nets) {
    if (/[\u0000-\u001f\u007f]|\$\{/.test(to)) blockers.push('网络名包含控制字符或变量，请先在原理图中处理。')
    for (const { ref, pin } of pins) {
      const key = pinKey(ref, pin)
      const pad = board.pads.get(key)
      if (!pad) {
        blockers.push('PCB 缺少焊盘 ' + ref + '.' + pin)
        continue
      }
      const from = pad.name
      targets.set(key, to)
      link(forward, from, to)
      link(reverse, to, from)
      if (from !== to) changes.push({ ref, pin, from, to })
    }
  }
  for (const [key, pad] of board.pads) {
    if (!targets.has(key)) blockers.push('原理图网表缺少引脚 ' + pad.ref + '.' + pad.pin)
  }
  // 同时求正向和反向映射，只有整组焊盘一一对应时才允许铜层跟随网络改名。
  const rename = new Map()
  for (const [from, to] of forward) {
    const [name] = to
    if (from && to.size === 1 && reverse.get(name).size === 1) rename.set(from, name)
  }
  for (const { name } of board.copper) {
    if (name && !rename.has(name) && (forward.has(name) || reverse.has(name))) blockers.push('网络 ' + name + ' 已有铜，不能自动拆网或并网。')
  }
  for (const name of reverse.keys()) {
    if (!forward.has(name) && board.table.has(name)) blockers.push('目标网络 ' + name + ' 已存在，无法确认原有用途。')
  }
  return { report: { changes, blockers: [...new Set(blockers)], version: list.version }, rename, targets }
}

function rewrite(text, board, { rename, targets }) {
  const edits = []
  const replace = (node, value) => edits.push({ ...board.spans.get(node), value })
  const destination = new Set(targets.values())
  const current = new Set([...board.pads.values()].map((pad) => pad.name))
  const ids = new Map()
  let next = 1
  for (const [from, { id, decl }] of board.table) {
    next = Math.max(next, id + 1)
    if (!from || !current.has(from)) continue
    const to = rename.get(from)
    if (!to) {
      replace(decl, '')
      continue
    }
    ids.set(to, id)
    if (from !== to) replace(decl, '(net ' + id + ' ' + JSON.stringify(to) + ')')
  }
  if (board.numbered) {
    const declarations = []
    for (const to of destination) {
      if (ids.has(to)) continue
      if (next > 2147483647) throw new Error('网络编号超限。')
      ids.set(to, next)
      declarations.push('(net ' + next++ + ' ' + JSON.stringify(to) + ')')
    }
    if (declarations.length) {
      const start = board.spans.get(child(board.root, 'footprint')).start
      edits.push({ start, end: start, value: declarations.join('\n  ') + '\n  ' })
    }
  }
  function update(record, to) {
    if (!to) return
    const quoted = JSON.stringify(to)
    const id = ids.get(to)
    if (record.name === to && (record.style === 'name' || atom(record.entry, 0) === id)) return
    if (record.style !== 'name' && !id) throw new Error('目标网络缺少编号，请检查原始板文件。')
    const net = record.style === 'name' ? quoted : record.style === 'id' ? String(id) : id + ' ' + quoted
    if (record.entry) replace(record.entry, '(net ' + net + ')')
    else {
      const start = board.spans.get(record.owner).end - 1
      edits.push({ start, end: start, value: ' (net ' + net + ')' })
    }
    if (record.label) replace(record.label, '(net_name ' + quoted + ')')
  }
  for (const [key, pad] of board.pads) update(pad, targets.get(key))
  for (const item of board.copper) update(item, rename.get(item.name))
  const output = []
  let offset = 0
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start)) {
    if (start < offset) throw new Error('网络修改范围重叠。')
    output.push(text.slice(offset, start), value)
    offset = end
  }
  const updated = output.join('') + text.slice(offset)
  if (Buffer.byteLength(updated) > 32 * 1024 * 1024) throw new Error('更新后板文件超过 32 MB。')
  const result = boardRecords(updated)
  if (result.fingerprint !== board.fingerprint || result.blockers.length ||
    result.copper.some((item, index) => item.name !== (rename.get(board.copper[index].name) ?? board.copper[index].name)) ||
    [...targets].some(([key, name]) => result.pads.get(key)?.name !== name)) {
    throw new Error('网络或铜层几何回读不符，已取消同步。')
  }
  return updated
}

export async function networkSync(input, model, options = {}) {
  const { project } = model
  const { boardFile, boardRevision, dir } = project
  if (!boardFile || !boardRevision || input.path !== boardFile || path.dirname(boardFile) !== dir ||
      input.boardRevision !== boardRevision || !input.nativeRevision || typeof input.preview !== 'boolean' ||
      (project.nativeRevision && input.nativeRevision !== project.nativeRevision) || nativeRevision(project) !== input.nativeRevision) {
    throw new Error('工程文件路径或版本已变化，请重新加载 PCB 和原理图后再同步。')
  }
  const list = await nativeNetlist({ ...project, nativeRevision: input.nativeRevision })
  const original = fs.readFileSync(boardFile, 'utf8')
  if (hash(original) !== boardRevision || !list.sources.some((item) => item.path === path.basename(boardFile) && item.sha256 === boardRevision)) {
    throw new Error('PCB 版本已变化，请重新加载。')
  }
  const board = boardRecords(original)
  const actions = plan(board, list)
  const { report } = actions
  if (input.preview) return { report }
  if (report.blockers.length) throw new Error('网络同步已阻止。' + report.blockers.slice(0, 4).join('、'))
  if (!report.changes.length) throw new Error('没有需要同步的焊盘网络。')
  const updated = rewrite(original, board, actions)
  const target = fs.mkdtempSync(path.join(dir, 'network-'))
  try {
    for (const source of list.sources) {
      const file = path.join(dir, source.path)
      const dest = path.join(target, source.path)
      if (!fs.lstatSync(file).isFile()) throw new Error('工程源文件已变化。')
      const bytes = fs.readFileSync(file)
      if (hash(bytes) !== source.sha256) throw new Error('同步期间源文件已变化。')
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, file === boardFile ? updated : bytes, { flag: 'wx' })
    }
    const copy = loadProjectModel(resolveProjectTarget(target, path.join(target, path.basename(boardFile))), options)
    const readback = new Map(copy.pcb.pins.map((pin) => [pinKey(pin.ref, String(pin.pin)), pin.net]))
    const expected = list.sources.map((item) => item.path === path.basename(boardFile) ? { ...item, sha256: hash(updated) } : item)
    if (copy.project.boardRevision !== hash(updated) || nativeRevision(copy.project) !== hash(JSON.stringify(expected)) ||
        [...actions.targets].some(([key, name]) => readback.get(key) !== name)) {
      throw new Error('网络同步副本回读不符，已取消同步。')
    }
    if (nativeRevision(project) !== list.revision) throw new Error('同步期间源工程已变化，请重新加载。')
    return { model: copy }
  } catch (error) {
    fs.rmSync(target, { recursive: true, force: true })
    throw error
  }
}
