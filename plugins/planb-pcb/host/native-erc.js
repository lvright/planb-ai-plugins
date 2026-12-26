import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { atom, child, children, parseSexpr } from './sexpr.js'
import { findKicadCli, invoke, schematicSources } from './fab-kicad.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { generatedLibraryFiles } from './generated-libraries.js'

const sha = (data) => createHash('sha256').update(data).digest('hex')
const relative = (dir, file) => path.relative(dir, file).split(path.sep).join('/')
const stat = (file) => fs.lstatSync(file, { throwIfNoEntry: false })

function read(file) {
  const entry = stat(file)
  if (!entry?.isFile() || !entry.size || entry.size > 32 * 1024 * 1024) {
    throw new Error('文件缺失、为空、不是普通文件或超过 32 MB，请检查 ' + path.basename(file))
  }
  return fs.readFileSync(file)
}

function snapshot(project, destination) {
  const root = project.schematicRoot || project.schematicFiles?.find((file) =>
    path.basename(file).toLowerCase() === project.name?.toLowerCase() + '.kicad_sch') || project.schematicFiles?.[0]
  if (!root || !/\.kicad_sch$/i.test(root) || project.sourceFormat === 'eprj3') {
    throw new Error('请选择含主原理图的 KiCad 工程。')
  }
  const dir = path.resolve(project.dir || path.dirname(root))
  const main = path.resolve(dir, root)
  if (path.dirname(main) !== dir || !stat(dir)?.isDirectory()) throw new Error('主原理图必须位于工程根目录。')
  const sources = []
  const sheets = new Map()
  function record(file, data) {
    const name = relative(dir, file)
    sources.push({ path: name, sha256: sha(data) })
    if (destination) {
      const copy = path.join(destination, name)
      fs.mkdirSync(path.dirname(copy), { recursive: true })
      fs.writeFileSync(copy, data, { flag: 'wx' })
    }
  }
  const files = schematicSources(main, ({ file, uuid, links, data }) => {
    sheets.set(file, { uuid, links })
    record(file, data)
  })
  if (!files.length) throw new Error('主原理图缺失，请重新打开工程。')
  for (const [ext, explicit] of [['pro', project.proFile], ['pcb', project.boardFile], ['dru', null]]) {
    const sibling = main.replace(/\.kicad_sch$/i, '.kicad_' + ext)
    const file = explicit ? path.resolve(dir, explicit) : sibling
    if (path.dirname(file) !== dir || file.toLowerCase() !== sibling.toLowerCase()) {
      throw new Error('工程、PCB 与主原理图必须同名，无法确认适用的规则。')
    }
    if (!explicit && !stat(file)) continue
    const data = read(file)
    if (ext === 'pro') {
      const settings = JSON.parse(data.toString('utf8'))
      if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('工程配置无效，请检查 .kicad_pro。')
    }
    record(file, data)
  }
  for (const file of generatedLibraryFiles(dir)) record(file, read(file))
  sources.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const revision = sha(JSON.stringify(sources))
  const paths = new Map()
  // 一份子图可以实例化多次。原生报告按实例 UUID 路径区分，文件名不能作为实例标识。
  function visit(file, key) {
    if (paths.has(key) || paths.size >= 4096) throw new Error('原理图页实例重复或超过 4096 页。')
    paths.set(key, relative(dir, file))
    for (const link of sheets.get(file).links) {
      if (!link.uuid) throw new Error('层次图缺少页实例 UUID，请用原生编辑器重新保存。')
      visit(link.file, key + '/' + link.uuid)
    }
  }
  visit(main, '/' + sheets.get(main).uuid)
  return { revision, sources, main: path.basename(main), paths }
}

export function nativeRevision(project) {
  return snapshot(project).revision
}

function parseErc(text, input, version) {
  let report
    try { report = JSON.parse(text) } catch { throw new Error('原生 ERC 检查结果无法读取，请检查 KiCad 版本。') }
  const levels = report?.included_severities
  if (report?.source !== input.main || report.kicad_version !== version || report.coordinate_units !== 'mm' ||
      !Array.isArray(report.sheets) || !report.sheets.length ||
      (levels && (!Array.isArray(levels) || !['error', 'warning', 'exclusion'].every((name) => levels.includes(name))))) {
    throw new Error('原生 ERC 报告与工程、版本、坐标单位或检查范围不符。')
  }
  const issues = []
  const summary = { error: 0, warn: 0, info: 0 }
  const seen = new Set()
  for (const sheet of report.sheets) {
    const file = input.paths.get(sheet.uuid_path)
    if (!file || seen.has(sheet.uuid_path) || !Array.isArray(sheet.violations)) {
      throw new Error('原生 ERC 报告包含无效页或重复页，请检查层次图。')
    }
    seen.add(sheet.uuid_path)
    for (const item of sheet.violations) {
      if (!['error', 'warning'].includes(item?.severity) || !item.type || typeof item.description !== 'string' ||
          !Array.isArray(item.items) || item.items.some((part) => !Number.isFinite(part?.pos?.x) || !Number.isFinite(part.pos.y))) {
        throw new Error('原生 ERC 报告包含无效的规则或坐标。')
      }
      const excluded = item.excluded === true
      const level = excluded ? 'info' : item.severity === 'warning' ? 'warn' : 'error'
      summary[level]++
      const pos = item.items[0]?.pos
      issues.push({
        level, type: item.type, title: (excluded ? '已排除 · ' : '') + item.description,
        detail: [item.type, ...item.items.map((part) => part.description)].filter(Boolean).join(' · '),
        file, sheet: sheet.path, uuidPath: sheet.uuid_path, x: pos?.x ?? null, y: pos?.y ?? null, excluded,
      })
    }
  }
  if (seen.size !== input.paths.size) throw new Error('原生 ERC 报告缺少原理图页，结果不完整。')
  issues.sort((a, b) => ['error', 'warn', 'info'].indexOf(a.level) - ['error', 'warn', 'info'].indexOf(b.level))
  const ignored = (report.ignored_checks || []).map((rule) => rule.key)
  return { issues, summary, ignored, sheets: seen.size, excluded: summary.info }
}

// KiCad 未安装时仍提供一份可审计的本地检查结果。它只检查能从原理图文件确定的
// 连接、位号、值和封装，不伪装成 KiCad 原生 ERC。原生 CLI 可用时仍优先使用原生结果。
export function builtinErc(project) {
  const input = snapshot(project)
  const issues = []
  const summary = { error: 0, warn: 0, info: 0 }
  const tolerance = 1e-3
  const samePoint = (left, right) => Math.abs(Number(left?.x) - Number(right?.x)) <= tolerance &&
    Math.abs(Number(left?.y) - Number(right?.y)) <= tolerance
  const root = path.resolve(project.dir || path.dirname(project.schematicRoot))
  for (const [uuidPath, relativeFile] of input.paths) {
    const file = path.join(root, relativeFile)
    const parsed = parseKicadSchematic(read(file).toString('utf8')).schematic
    const wires = parsed.items.filter((item) => item.t === 'line' && item.layer === 'sch-wire')
    const labels = parsed.items.filter((item) => item.t === 'label')
    const noConnects = Array.isArray(parsed.noConnects) ? parsed.noConnects : []
    const pins = parsed.items.filter((item) => item.t === 'pin' && item.ref && item.pin)
    const ports = [...labels, ...parsed.sheets.flatMap((sheet) => sheet.pins || []), ...pins]
    const connected = (pin) => {
      const endpoint = { x: Number(pin.x), y: Number(pin.y) }
      return wires.some((wire) => samePoint(endpoint, { x: wire.x1, y: wire.y1 }) || samePoint(endpoint, { x: wire.x2, y: wire.y2 })) ||
        ports.some((port) => port !== pin && samePoint(endpoint, port)) || noConnects.some((point) => samePoint(endpoint, point))
    }
    for (const pin of pins) {
      if (connected(pin)) continue
      const position = { x: Number(pin.x), y: Number(pin.y) }
      issues.push({ level: 'error', type: 'pin_not_connected', title: '引脚未连接',
        detail: String(pin.ref) + '.' + String(pin.pin) + ' 未检测到导线、网络标签或无连接标记。',
        file: relativeFile, sheet: uuidPath, uuidPath, x: position.x, y: position.y, excluded: false })
      summary.error++
    }
    const refs = new Set()
    for (const symbol of parsed.symbols || []) {
      const ref = String(symbol.ref || '').trim()
      if (!ref || ref.startsWith('#')) continue
      if (refs.has(ref)) {
        issues.push({ level: 'error', type: 'duplicate_reference', title: '位号重复',
          detail: '位号 ' + ref + ' 在同一原理图页出现多次。', file: relativeFile, sheet: uuidPath, uuidPath,
          x: Number(symbol.x), y: Number(symbol.y), excluded: false })
        summary.error++
      }
      refs.add(ref)
      if (!String(symbol.value || '').trim() || String(symbol.value).trim() === '?') {
        issues.push({ level: 'warn', type: 'missing_value', title: '器件值未指定',
          detail: ref + ' 缺少可核对的器件值或型号。', file: relativeFile, sheet: uuidPath, uuidPath,
          x: Number(symbol.x), y: Number(symbol.y), excluded: false })
        summary.warn++
      }
      if (!String(symbol.footprint || '').trim()) {
        issues.push({ level: 'warn', type: 'missing_footprint', title: '器件封装未指定',
          detail: ref + ' 没有原理图封装属性，无法确认 PCB 焊盘与贴装工艺。', file: relativeFile, sheet: uuidPath, uuidPath,
          x: Number(symbol.x), y: Number(symbol.y), excluded: false })
        summary.warn++
      }
    }
  }
  issues.sort((left, right) => ['error', 'warn', 'info'].indexOf(left.level) - ['error', 'warn', 'info'].indexOf(right.level))
  return {
    version: '内置 ERC（未提供 KiCad 运行时）', engine: 'builtin', native: false,
    revision: input.revision, sources: input.sources, issues, summary,
    ignored: [], sheets: input.paths.size, excluded: 0,
    note: '当前未找到 KiCad 命令行工具，已运行内置连线、位号、值和封装检查。完整电气类型检查仍需 KiCad 9 或更新版本的便携运行时。',
  }
}

function parseNetlist(text, input) {
  const root = parseSexpr(text)
  const design = child(root, 'design')
  const source = atom(child(design, 'source'), 0)
  if (root.name !== 'export' || typeof source !== 'string' || path.basename(source) !== input.main ||
      children(root, 'components').length !== 1 || children(root, 'nets').length !== 1) {
    throw new Error('原生网表缺少器件、网络或源文件不匹配。')
  }
  const pages = children(design, 'sheet')
  if (pages.length !== input.paths.size) throw new Error('原生网表页数与层次原理图不符。')
  const value = (node, name) => String(atom(child(node, name), 0) ?? '')
  const refs = new Set()
  const components = children(child(root, 'components'), 'comp').map((part) => {
    const ref = value(part, 'ref')
    if (!ref.trim() || ref.includes('?') || refs.has(ref)) throw new Error('原生网表存在缺失、重复或未分配的位号 ' + ref + '。')
    refs.add(ref)
    return { ref, value: value(part, 'value'), footprint: value(part, 'footprint') }
  })
  const names = new Set()
  const seen = new Set()
  const nets = children(child(root, 'nets'), 'net').map((net) => {
    const name = value(net, 'name')
    if (!name.trim() || names.has(name)) throw new Error('原生网表存在空名或重名网络 ' + name + '。')
    names.add(name)
    const pins = children(net, 'node').map((node) => {
      const ref = value(node, 'ref')
      const pin = value(node, 'pin')
      const key = JSON.stringify([ref, pin])
      if (!refs.has(ref) || !pin.trim() || seen.has(key)) throw new Error('原生网表引脚缺失、重复或未关联器件 ' + ref + '.' + pin + '。')
      seen.add(key)
      return { ref, pin }
    })
    if (!pins.length) throw new Error('原生网表缺少网络 ' + name + ' 的引脚。')
    return { name, pins }
  })
  return { nets, components, sheets: pages.length }
}

async function run(project, erc) {
  const cli = findKicadCli(fs.realpathSync(project.workspace || project.dir || path.dirname(project.schematicRoot)))
    if (!cli) throw new Error('未找到 KiCad 命令行工具，原生 ERC 未执行。请导入对应平台的完整 KiCad 便携运行时，或在环境变量 PLANB_KICAD_CLI 中填写 kicad-cli 的绝对路径后重试。')
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-native-erc-'))
  try {
    const dir = path.join(temp, 'project')
    const config = path.join(temp, 'config')
    fs.mkdirSync(config)
    const input = snapshot(project, dir)
    const { revision, sources, main } = input
    if (project.nativeRevision && project.nativeRevision !== revision) throw new Error('工程版本已变化，请刷新后重新检查。')
    const version = await invoke(cli, ['version'], temp, config)
    if (!(Number(version.match(/^(\d+)\./)?.[1]) >= 9)) throw new Error('请使用 KiCad 9 或更新版本。')
    const args = erc ? ['sch', 'erc', '--format', 'json', '--units', 'mm', '--severity-all']
      : ['sch', 'export', 'netlist', '--format', 'kicadsexpr']
    const report = path.join(temp, erc ? 'erc.json' : 'schematic.net')
    await invoke(cli, [...args, '--output', report, path.join(dir, main)], temp, config)
    const copy = { dir, schematicRoot: path.join(dir, main) }
    if (nativeRevision(project) !== revision || nativeRevision(copy) !== revision) {
      throw new Error('检查期间工程源文件或临时副本发生变化，请刷新后重试。')
    }
    const text = read(report).toString('utf8')
    const result = erc ? parseErc(text, input, version) : parseNetlist(text, input)
    return { version, revision, sources, native: true, ...result }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

export async function nativeErc(project) {
  return run(project, true)
}

export async function nativeNetlist(project) {
  return run(project, false)
}
