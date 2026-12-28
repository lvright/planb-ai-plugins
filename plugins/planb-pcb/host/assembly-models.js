// 模型只从已打开的板读取。把已校验的本地实体复制到隔离目录，避免工程中的路径、变量或网络地址直接传给转换器。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { parseKicadPcb } from './kicad-pcb.js'
import { matchLibraryModel } from './assembly-library.js'
import { atom, child, children, num, parseSexpr } from './sexpr.js'
import { findKicadCli, invoke } from './fab-kicad.js'
import { environmentForKicadCli } from './kicad-runtime.js'

const MB = 1024 * 1024
const active = new Map()

export function assemblyLibraries(cli) {
  const env = environmentForKicadCli(cli, {})
  const bin = path.dirname(cli)
  return [...new Set([
    ...Object.entries(env).filter(([key]) => /^KICAD\d+_3DMODEL_DIR$/.test(key)).map(([, dir]) => dir),
    path.resolve(bin, '../SharedSupport/3dmodels'),
    path.resolve(bin, '../share/kicad/3dmodels'),
    path.resolve(bin, '../3dmodels'),
  ])].filter(dir => fs.existsSync(dir))
}

export function resolveAssemblyFile(source, project, libraries) {
  const raw = String(source || '').replaceAll('\\', '/')
  if (!/\.(step|stp|wrl)$/i.test(raw) || /[\0-\x1f]|(^|\/)\.\.(\/|$)|^\/\/|:\/\//.test(raw)) return ''
  const lib = /^\$\{(?:KICAD\d+_3DMODEL_DIR|KISYS3DMOD)\}\//.test(raw)
  const file = raw.replace(/^\$\{(?:KICAD\d+_3DMODEL_DIR|KISYS3DMOD|KIPRJMOD)\}\//, '')
  if (file.includes('$') || (lib && path.isAbsolute(file)) || /:/.test(file.replace(/^[a-z]:\//i, ''))) return ''
  const names = /\.wrl$/i.test(file) ? ['.step', '.stp'].map(ext => file.slice(0, -4) + ext) : [file]
  const roots = lib ? libraries : path.isAbsolute(file) ? [project, ...libraries] : [project]
  for (const root of roots) {
    for (const name of names) {
      try {
        const base = fs.realpathSync(root)
        const candidate = path.resolve(base, name)
        if (!candidate.startsWith(base + path.sep) || fs.realpathSync(candidate) !== candidate) continue
        const stat = fs.statSync(candidate)
        if (stat.isFile() && stat.size > 0 && stat.size <= 16 * MB) return candidate
      } catch { /* 模型缺失时继续找同名的本地实体 */ }
    }
  }
  return ''
}

function pose(node) {
  const fields = []
  for (const key of ['offset', 'scale', 'rotate']) {
    const xyz = child(node, key, 'xyz')
    const values = [0, 1, 2].map(i => xyz ? num(xyz, i) : key === 'scale' ? 1 : 0)
    if (values.some(n => !Number.isFinite(n) || Math.abs(n) > 3600 || (key === 'scale' && (n <= 0 || n > 100)))) return null
    fields.push('(' + key + ' (xyz ' + values.join(' ') + '))')
  }
  return fields.join(' ')
}

function modelContext(text, pcb, cli) {
  const spans = new Map()
  const root = text ? parseSexpr(text, null, (node, start, end) => {
    if (node.name === 'model' || node.name === 'footprint') spans.set(node, { start, end })
  }) : null
  const nodes = children(root, 'footprint')
  const libraries = assemblyLibraries(cli)
  const pads = new Map()
  for (const pad of pcb.items) {
    if (pad.t !== 'pad' || !Number.isInteger(pad.footprintIndex)) continue
    if (!pads.has(pad.footprintIndex)) pads.set(pad.footprintIndex, [])
    pads.get(pad.footprintIndex).push(pad)
  }
  const parts = []
  for (const [index, fp] of pcb.footprints.entries()) {
    if (fp.mechanicalOnly || fp.dnp || fp.schematicDnp) continue
    const footprint = nodes[fp.modelSourceIndex]
    const models = children(footprint, 'model')
    const entries = models.filter(n => !child(n, 'hide') && atom(n, 1) !== 'hide')
    const part = { index, fp, footprint, entries, bindings: [], source: 'board' }
    parts.push(part)
    if (models.length && !entries.length) {
      part.reason = '工程隐藏了模型'
      continue
    }
    if (entries.length && fp.hasLocalModel) {
      if (entries.length <= 8) part.bindings = entries.map(n => ({
        path: atom(n, 0), transform: child(n, 'at') ? null : pose(n),
      }))
      part.reason = '绑定文件缺失、超限或格式不支持'
      continue
    }
    part.reason = entries.length ? '未读取外部模型，未匹配本地实体' : '未找到脚位相符的本地实体'
    part.source = 'library'
    for (const modelDir of libraries) {
      const footprintDir = path.resolve(modelDir, '../footprints')
      const matched = matchLibraryModel(fp, pads.get(index) || [], { modelDir, footprintDir })
      if (!matched) continue
      const { offset, rotate } = matched
      if (!/^[a-zA-Z0-9_+.,()&-]+\.3dshapes\/[a-zA-Z0-9_+.,()&-]+\.step$/i.test(matched.path) ||
          ![offset, rotate].every(v => v?.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) <= 3600))) continue
      const file = resolveAssemblyFile(matched.path, modelDir, [])
      if (!file) continue
      const transform = '(offset (xyz ' + offset.join(' ') + ')) (scale (xyz 1 1 1)) (rotate (xyz ' + rotate.join(' ') + '))'
      part.bindings = [{ path: file, transform, libraryPath: matched.path }]
      break
    }
  }
  return { parts, spans, nodes, libraries }
}

// 只改模型记录。原有网络、焊盘、封装位姿和板框保持原字节。
function editModels(text, context, replacements, sanitize) {
  const edits = []
  for (const fp of context.nodes) {
    if (sanitize) {
      for (const entry of children(fp, 'model')) edits.push({ ...context.spans.get(entry), value: '' })
    }
    const value = replacements.get(fp)
    if (value) {
      const end = context.spans.get(fp).end - 1
      edits.push({ start: end, end, value: '\n    ' + value + '\n  ' })
    }
  }
  let from = 0
  const chunks = []
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start)) {
    chunks.push(text.slice(from, start), value)
    from = end
  }
  return chunks.join('') + text.slice(from)
}

export function bindGeneratedModels(text, model, cli) {
  if (!cli || !model.project.boardRevision || !model.pcb?.footprints?.length) return text
  if (createHash('sha256').update(text).digest('hex') !== model.project.boardRevision) throw new Error('板文件已变化，请重新生成。')
  const clean = text.replace(/^\uFEFF/, '')
  const context = modelContext(clean, model.pcb, cli)
  const replacements = new Map()
  const variable = Object.keys(environmentForKicadCli(cli, {})).find(k => /^KICAD\d+_3DMODEL_DIR$/.test(k)) || 'KICAD10_3DMODEL_DIR'
  for (const part of context.parts) {
    const [model] = part.bindings
    if (part.entries.length || !part.footprint || !model?.libraryPath) continue
    replacements.set(part.footprint, '(model "$' + '{' + variable + '}/' + model.libraryPath + '" ' + model.transform + ')')
  }
  return replacements.size ? editModels(clean, context, replacements, false) : text
}

function stageModels({ cli, text, project, scratch, pcb }) {
  const context = modelContext(text, pcb, cli)
  const { parts, libraries } = context
  const copies = new Map()
  let total = 0
  function register({ path: source, transform }) {
    if (!transform) return null
    const file = resolveAssemblyFile(source, project, libraries)
    if (!file) return null
    if (!copies.has(file)) {
      const size = fs.statSync(file).size
      if (total + size > 64 * MB || copies.size >= 96) return null
      const data = fs.readFileSync(file)
      if (!/^\s*ISO-10303-21;/i.test(data.toString('ascii', 0, 128)) ||
          /\b(?:EXTERNALLY_DEFINED_ITEM|EXTERNAL_SOURCE|DOCUMENT_FILE)\s*\(|\bREFERENCE\s*;/i.test(data.toString('latin1'))) return null
      const local = 'part-' + copies.size + '.step'
      fs.writeFileSync(path.join(scratch, local), data, { flag: 'wx' })
      copies.set(file, local)
      total += size
    }
    return '(model "' + copies.get(file) + '" ' + transform + ')'
  }
  for (const part of parts) {
    const staged = part.bindings.map(register)
    part.staged = staged.every(Boolean) ? staged : []
  }
  return context
}

export function prepareAssemblyBoard({ cli, text, project, scratch }) {
  const clean = text.replace(/^\uFEFF/, '')
  const context = stageModels({ cli, text: clean, project, scratch, pcb: parseKicadPcb(clean).pcb })
  const replacements = new Map(), missing = []
  for (const { footprint, fp, staged } of context.parts) {
    if (staged.length) replacements.set(footprint, staged.join('\n    '))
    else missing.push(fp.ref || '未标注')
  }
  const safe = editModels(clean, context, replacements, true)
  return { text: safe, count: replacements.size, total: context.parts.length, missing }
}

async function convert(model) {
  const { boardFile, boardRevision, sourceFormat } = model.project
  if (sourceFormat === 'eprj3') {
    return { instances: [], missing: model.pcb.footprints.filter(fp => !fp.mechanicalOnly && !fp.dnp).map((fp, index) => ({ index, reason: '立创工程未提供可读取的 KiCad 模型绑定' })) }
  }
  const project = path.dirname(boardFile)
  const cli = findKicadCli(project)
  if (!cli) throw new Error('本机未就绪，暂用封装估算。请在检查页准备 KiCad 后重试。')
  let text = ''
  if (sourceFormat !== 'eprj3') {
    if (fs.statSync(boardFile).size > 32 * MB) throw new Error('板文件过大，请缩小后重试。')
    text = fs.readFileSync(boardFile, 'utf8')
    if (createHash('sha256').update(text).digest('hex') !== boardRevision) throw new Error('板文件已变化，请重新解析。')
  }
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-assembly-'))
  try {
    const { parts } = stageModels({ cli, text, project, scratch, pcb: model.pcb })
    const templates = new Map(), instances = [], missing = []
    for (const { index, source, reason, staged } of parts) {
      if (!staged.length || templates.size + staged.filter(key => !templates.has(key)).length > 128) {
        missing.push({ index, reason: staged.length ? '超出单板实体预算' : reason })
        continue
      }
      const names = staged.map(binding => {
        if (!templates.has(binding)) templates.set(binding, 'M' + (templates.size + 1))
        return templates.get(binding)
      })
      instances.push({ index, names, source })
    }
    if (!instances.length) return { instances, missing }
    // 每种模型与偏移只转换一次。固定板厚与原点，客户端再按实际贴装面和封装坐标装配。
    const footprints = [...templates].map(([binding, id]) =>
      '(footprint "Part" (layer "F.Cu") (at 20 20) (property "Reference" "' + id + '" (at 0 0) (layer "F.SilkS")) ' + binding + ')')
    const board = '(kicad_pcb (version 20240108) (generator pcbnew) (general (thickness 1.6)) ' +
      '(layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user)) ' +
      '(gr_rect (start 0 0) (end 40 40) (stroke (width 0.1) (type default)) (fill no) (layer "Edge.Cuts")) ' +
      footprints.join('\n') + ')'
    fs.writeFileSync(path.join(scratch, 'parts.kicad_pcb'), board)
    await invoke(cli, ['pcb', 'export', 'glb', '--no-board-body', '--user-origin', '20x20mm', '-o', 'parts.glb', 'parts.kicad_pcb'], scratch, scratch)
    const result = path.join(scratch, 'parts.glb')
    if (!fs.existsSync(result) || fs.statSync(result).size > 24 * MB) throw new Error('装配实体缺失或过大，请检查绑定的模型。')
    const glb = fs.readFileSync(result)
    if (glb.toString('ascii', 0, 4) !== 'glTF' || glb.readUInt32LE(8) !== glb.length) throw new Error('无法读取转换出的实体。')
    const manifest = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
    if (manifest.buffers?.length !== 1 || manifest.buffers[0].uri || manifest.images?.length || !manifest.meshes?.length) {
      throw new Error('未获得独立的本地模型，请检查 STEP 绑定。')
    }
    return { instances, missing, binary: glb.toString('base64') }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

export async function assemblyModels(model, revision) {
  if (!revision || model.project.assemblyRevision !== revision) throw new Error('板文件已变化，请重新解析。')
  const key = model.project.boardFile + ':' + revision
  if (active.has(key)) return active.get(key)
  if (active.size >= 2) throw new Error('正在转换其他工程，请稍后重试。')
  const work = convert(model)
  active.set(key, work)
  try {
    return await work
  } finally {
    active.delete(key)
  }
}
