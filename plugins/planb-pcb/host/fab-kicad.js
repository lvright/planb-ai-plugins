// 原生制造链使用同一份板和同名工程规则，拒绝检查失败后退回其它数据源。
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { atom, atoms, child, children, nodes, parseSexpr } from './sexpr.js'
import { assertDevicePins } from './device-pins.js'
import { parseKicadPcb } from './kicad-pcb.js'
import { checkComponentPackages } from './package-identity.js'
import { environmentForKicadCli, rememberKicadCli, resolveKicadCli, validateKicadCli } from './kicad-runtime.js'

const runFile = promisify(execFile)
const CLI_NAMES = process.platform === 'win32'
  ? ['kicad-cli.exe', 'kicad-cli-nightly.exe']
  : ['kicad-cli', 'kicad-cli-nightly']
const CLI_VARS = ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR', 'PATH', 'LANG', 'LC_ALL', 'DISPLAY', 'WAYLAND_DISPLAY', 'XDG_CONFIG_HOME', 'KICAD_CONFIG_HOME']
export const CRITICAL = new Set([
  'clearance', 'shorting_items', 'tracks_crossing', 'unconnected_items', 'invalid_outline',
  'copper_edge_clearance', 'hole_clearance', 'hole_to_hole', 'track_width', 'via_diameter', 'annular_width', 'drill_out_of_range',
])
export const PARITY = new Set([
  'duplicate_footprints', 'missing_footprint', 'extra_footprint', 'net_conflict',
  'footprint_symbol_mismatch', 'footprint_symbol_field_mismatch',
])
export const ELECTRICAL = new Set([
  'unconnected_wire_endpoint', 'multiple_net_names', 'pin_not_connected', 'pin_not_driven', 'power_pin_not_driven', 'missing_power_pin', 'pin_to_pin',
  'duplicate_reference', 'unannotated', 'duplicate_sheet_names', 'different_unit_net', 'different_unit_footprint',
  'hier_label_mismatch', 'label_dangling', 'wire_dangling', 'no_connect_connected', 'bus_definition_conflict',
  'bus_entry_needed', 'bus_label_syntax', 'bus_to_bus_conflict', 'bus_to_net_conflict', 'conflicting_netclasses',
])

export function findKicadCli(workspace) {
  const configured = (process.env.PLANB_KICAD_CLI || process.env.KICAD_CLI || process.env.KICAD_CLI_PATH || '').trim()
  if (!configured) {
    const runtime = resolveKicadCli(workspace)
    if (runtime) return runtime.cli
  }
  const pathDirs = (process.env.PATH || '')
    .split(path.delimiter)
    .map((dir) => dir.trim())
    .filter(Boolean)
  const pathCandidates = CLI_NAMES.flatMap((name) => pathDirs.map((dir) => path.join(dir, name)))
  const configuredCandidates = configured
    ? (path.isAbsolute(configured) ? [configured] : pathDirs.map((dir) => path.join(dir, configured)))
    : []
  const candidates = configured ? configuredCandidates : [
    ...pathCandidates,
    // Electron 的 PATH 可能不包含包管理器目录，补上常见安装位置。
    ...CLI_NAMES.flatMap((name) => [
      '/opt/homebrew/bin/' + name,
      '/usr/local/bin/' + name,
      '/usr/bin/' + name,
      '/Applications/KiCad/KiCad.app/Contents/MacOS/' + name,
      '/Applications/KiCad.app/Contents/MacOS/' + name,
      '/Applications/KiCad-nightly.app/Contents/MacOS/' + name,
    ]),
    ...['10.0', '9.0'].flatMap((version) => CLI_NAMES.map((name) =>
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'KiCad', version, 'bin', name))),
    ...['10.0', '9.0'].flatMap((version) => CLI_NAMES.map((name) =>
      path.join(process.env.ProgramW6432 || process.env.ProgramFiles || 'C:\\Program Files', 'KiCad', version, 'bin', name))),
  ]
  for (const candidate of candidates) {
    if (!path.isAbsolute(candidate)) continue
    try {
      const file = fs.realpathSync(candidate)
      const rel = path.relative(workspace, file)
      if (!path.isAbsolute(rel) && !rel.startsWith('..' + path.sep)) continue
      fs.accessSync(file, fs.constants.X_OK)
      if (fs.statSync(file).isFile()) {
        rememberKicadCli(file, { cli: file, root: path.dirname(file), manifest: { version: 'unknown' }, source: configured ? 'explicit-cli' : 'system' })
        return file
      }
    } catch { /* 继续查找系统安装位置 */ }
  }
  if (configured) throw new Error('已指定的 KiCad 命令行工具位置无效，请确认路径指向可执行文件后重试。')
  return null
}

export async function invoke(cli, args, cwd, isolatedHome) {
  await validateKicadCli(cli)
  let env = Object.fromEntries(CLI_VARS.filter((key) => process.env[key]).map((key) => [key, process.env[key]]))
  env = environmentForKicadCli(cli, env)
  if (isolatedHome) {
    for (const key of ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'KICAD_CONFIG_HOME', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'TEMP', 'TMP', 'TMPDIR']) {
      env[key] = isolatedHome
    }
  }
  try {
    const result = await runFile(cli, args, { cwd, env, timeout: 120000, maxBuffer: 2 * 1024 * 1024, windowsHide: true })
    return result.stdout.trim()
  } catch (error) {
    if (error.killed || error.code === 'ETIMEDOUT') throw new Error('KiCad 命令行工具运行超时，请稍后重试。')
    if (error.code === 'ENOENT') throw new Error('KiCad 命令行工具路径失效，原生检查未执行。请确认 kicad-cli 可执行文件仍在该路径，或设置环境变量 PLANB_KICAD_CLI。')
    const detail = String(error.stderr || error.stdout || '').trim().replace(/\s+/g, ' ').slice(0, 240)
    throw new Error('KiCad 命令行工具没有完成检查或导出。请确认便携运行时为 KiCad 9 或更新版本、工程文件完整后重试。' + (detail ? ' 原因：' + detail : ''))
  }
}

function checkReport(file, source, checkSchematic) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false })
  if (!stat?.isFile() || stat.size > 32 * 1024 * 1024) throw new Error('DRC 报告缺失或超过 32 MB，请在 EDA 中复核。')
  let report
  try { report = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { throw new Error('设计规则检查结果无法读取，请检查 KiCad 版本。') }
  if (!Array.isArray(report?.violations) || !Array.isArray(report.unconnected_items)
    || (report.source && path.basename(report.source) !== path.basename(source))
    || (report.included_severities && !report.included_severities.includes('error'))) {
    throw new Error('DRC 报告与当前板不匹配或缺少错误、未连接检查，已阻止导出。')
  }
  if (checkSchematic && !Array.isArray(report.schematic_parity)) {
    throw new Error('原生 DRC 报告缺少原理图一致性结果，已阻止导出。请检查同名原理图和 KiCad 版本。')
  }
  const parity = [...(report.schematic_parity || []), ...report.violations.filter((issue) => checkSchematic && PARITY.has(issue?.type))]
  if (parity.length) {
    const problem = parity[0]
    const hint = [problem?.type, problem?.description, problem?.items?.[0]?.description].filter(Boolean).join(' · ').slice(0, 320)
    throw new Error('原理图与 PCB 不一致，共 ' + parity.length + ' 处。' + hint + ' 请将原理图变更同步到板后再导出。')
  }
  const errors = report.violations.filter((issue) => issue?.severity !== 'warning' || issue.excluded || CRITICAL.has(issue.type))
  const open = report.unconnected_items
  const ignored = (report.ignored_checks || []).map((check) => check.key)
  // 旧版报告可能省略已忽略规则，从同名工程补查。
  const project = source.replace(/\.kicad_pcb$/i, '.kicad_pro')
  if (fs.existsSync(project)) {
    const settings = JSON.parse(fs.readFileSync(project, 'utf8')).board?.design_settings?.rule_severities
    for (const [key, severity] of Object.entries(settings || {})) {
      if (severity === 'ignore' && !ignored.includes(key)) ignored.push(key)
    }
  }
  const critical = ignored.filter((key) => CRITICAL.has(key) || (checkSchematic && PARITY.has(key)))
  if (critical.length) throw new Error('工程禁用了关键 DRC 规则 ' + critical.join('、') + '，请启用后再导出。')
  if (errors.length || open.length) {
    const example = errors[0] || open[0]
    const reason = [example?.type, example?.description, example?.items?.[0]?.description].filter(Boolean).join(' · ').slice(0, 320)
    throw new Error('DRC 阻止导出，错误、关键警告或排除项 ' + errors.length + ' 处，未连接 ' + open.length + ' 处。' + reason + ' 请先在 PCB 编辑器中处理，再重新导出。')
  }
  return { errors: 0, unconnected: 0, warnings: report.violations.length, ignored, schematicParity: checkSchematic ? 'checked' : 'no-schematic' }
}

function csvField(value) {
  return '"' + String(value || '').replace(/[\r\n]+/g, ' ').replace(/"/g, '""') + '"'
}

async function checkElectrical(checkedBoard, workspace, version, reportFile) {
  // 原生电气检查复用本模块的层次图读取和命令行适配，按需加载以避免启动时循环依赖。
  const { nativeErc } = await import('./native-erc.js')
  const project = checkedBoard.replace(/\.kicad_pcb$/i, '.kicad_pro')
  const schematicRoot = checkedBoard.replace(/\.kicad_pcb$/i, '.kicad_sch')
  const report = await nativeErc({ dir: path.dirname(checkedBoard), workspace, schematicRoot, boardFile: checkedBoard })
  if (report.version !== version) throw new Error('原生 ERC 与 DRC 使用的命令行版本不同，请检查安装路径。')
  const ignored = new Set(report.ignored)
  if (fs.existsSync(project)) {
    const settings = JSON.parse(fs.readFileSync(project, 'utf8')).erc?.rule_severities
    for (const [key, severity] of Object.entries(settings || {})) {
      if (severity === 'ignore') ignored.add(key)
    }
  }
  const disabled = [...ignored].filter((key) => ELECTRICAL.has(key))
  if (disabled.length) throw new Error('工程禁用了关键 ERC 规则 ' + disabled.join('、') + '，请启用后再导出。')
  const blockers = report.issues.filter((issue) => issue.level === 'error' || issue.excluded || ELECTRICAL.has(issue.type))
  if (blockers.length) {
    const first = blockers[0]
    const reason = [first.file, first.type, first.title].join(' · ').slice(0, 320)
    throw new Error('ERC 阻止导出，错误或关键规则违规（含排除项）共 ' + blockers.length + ' 处。' + reason + ' 请在原理图中检查并修复。')
  }
  fs.writeFileSync(reportFile, JSON.stringify({ ...report, ignored: [...ignored] }, null, 2) + '\n', { flag: 'wx' })
  return { status: 'checked', sheets: report.sheets, errors: report.summary.error, warnings: report.summary.warn,
    excluded: report.excluded, ignored: [...ignored] }
}

// 设计可能只有板文件。按板上实际封装导出，排除明确不装配或不进 BOM 的器件。
function boardBom(root) {
  const rows = [['Designator', 'Value', 'Footprint', 'Quantity', 'LCSC', 'MPN']]
  const refs = new Set()
  for (const fp of children(root, 'footprint')) {
    const attrs = atoms(child(fp, 'attr'))
    if (attrs.includes('exclude_from_bom') || attrs.includes('dnp')) continue
    const fields = new Map([...children(fp, 'fp_text'), ...children(fp, 'property')].map((item) => [String(atom(item, 0)).toLowerCase(), atom(item, 1)]))
    const ref = String(fields.get('reference') || '').trim()
    if (!ref || ref.includes('?') || refs.has(ref)) throw new Error('PCB 有缺失、未分配或重复的位号 ' + ref + '，请修正后再导出 BOM。')
    refs.add(ref)
    rows.push([ref, fields.get('value'), atom(fp, 0), 1, fields.get('lcsc') || fields.get('lcsc part #'), fields.get('mpn') || fields.get('manufacturer part number')])
  }
  return rows.map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n'
}

function fabricationLayers(root) {
  const wanted = /^(F|B)\.(Cu|Mask|Paste|SilkS|Silkscreen)$|^In\d+\.Cu$|^Edge\.Cuts$/
  const layers = nodes(child(root, 'layers')).map((layer) => atom(layer, 0)).filter((name) => wanted.test(name))
  if (!layers.includes('F.Cu') || !layers.includes('B.Cu') || !layers.includes('Edge.Cuts')) {
    throw new Error('板文件的层表缺少铜层或 Edge.Cuts，无法确认制造层。')
  }
  return layers
}

function digest(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return null
  if (!stat.isFile() || stat.size > 32 * 1024 * 1024) throw new Error('制造输入不是普通文件或超过 32 MB，请检查 ' + path.basename(file))
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

// 层次图按父页相对路径解析。只复制工程目录中的实际引用文件，保留目录结构。
export function schematicSources(boardFile, onSheet) {
  const root = path.dirname(boardFile)
  const main = boardFile.replace(/\.kicad_pcb$/i, '.kicad_sch')
  if (!fs.lstatSync(main, { throwIfNoEntry: false })) return []
  const seen = new Set()
  const active = new Set()
  let total = 0
  function visit(file) {
    const relative = path.relative(root, file)
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      throw new Error('层次原理图引用超出工程目录，请先将子图移入工程。')
    }
    if (active.has(file)) throw new Error('层次原理图存在循环引用，请检查 ' + relative)
    if (seen.has(file)) return
    let cursor = root
    for (const part of relative.split(path.sep)) {
      cursor = path.join(cursor, part)
      const entry = fs.lstatSync(cursor, { throwIfNoEntry: false })
      if (!entry || entry.isSymbolicLink() || (cursor === file ? !entry.isFile() : !entry.isDirectory())) {
        throw new Error('原理图缺失、类型无效或含符号链接，请检查 ' + relative)
      }
      if (cursor === file) {
        total += entry.size
        if (entry.size > 32 * 1024 * 1024 || total > 128 * 1024 * 1024 || seen.size >= 128 || active.size >= 32) {
          throw new Error('原理图文件大小、数量或层次超限，请在原生编辑器中复核。')
        }
      }
    }
    active.add(file)
    seen.add(file)
    const data = fs.readFileSync(file)
    const doc = parseSexpr(data.toString('utf8'))
    if (doc.name !== 'kicad_sch') throw new Error('不是有效的原理图文件，请检查 ' + relative)
    const links = []
    for (const sheet of children(doc, 'sheet')) {
      const properties = children(sheet, 'property').filter((prop) => /^sheet\s*file$/i.test(atom(prop, 0)))
      const name = properties.length === 1 ? atom(properties[0], 1) : null
      if (typeof name !== 'string' || !/\.kicad_sch$/i.test(name) || /[$:\\\0]/.test(name) || path.isAbsolute(name)) {
        throw new Error('层次原理图链接无法解析，请在 ' + relative + ' 中使用工程内的相对子图路径。')
      }
      const target = path.resolve(path.dirname(file), name)
      links.push({ file: target, uuid: atom(child(sheet, 'uuid'), 0) })
      visit(target)
    }
    onSheet?.({ file, uuid: atom(child(doc, 'uuid'), 0), links, data })
    active.delete(file)
  }
  visit(main)
  return [...seen]
}

export async function exportKicad(input) {
  const { boardFile, dir, text } = input
  const scratch = fs.mkdtempSync(path.join(dir, '.kicad-'))
  try {
    const checkedBoard = path.join(scratch, path.basename(boardFile))
    const schematics = schematicSources(boardFile)
    const inputs = ['.kicad_pro', '.kicad_dru'].map((ext) => boardFile.replace(/\.kicad_pcb$/i, ext))
    const rules = [...inputs, ...schematics].map((original) => {
      const copy = path.join(scratch, path.relative(path.dirname(boardFile), original))
      const hash = digest(original)
      if (hash) fs.mkdirSync(path.dirname(copy), { recursive: true })
      if (hash) fs.copyFileSync(original, copy, fs.constants.COPYFILE_EXCL)
      return { original, copy, hash }
    })
    fs.writeFileSync(checkedBoard, text, { flag: 'wx' })
    const sourceHash = digest(checkedBoard)
    function verifyInputs(checkedHash) {
      if (digest(boardFile) !== sourceHash || digest(checkedBoard) !== checkedHash ||
          rules.some(({ original, copy, hash }) => digest(original) !== hash || digest(copy) !== hash)) {
        throw new Error('制造期间板、原理图或规则源文件发生变化，已取消发布。请保存后重新导出。')
      }
    }
    verifyInputs(sourceHash)
    return await exportChecked({ ...input, checkedBoard, verifyInputs, checkSchematic: schematics.length > 0 })
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

// 转换器遇到缺模型也可能返回成功。要求比裸板多出实体，并逐位号复核每个预期模型的装配实例。
function stepEvidence(file) {
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 256 * 1024 * 1024) return null
  const text = fs.readFileSync(file, 'latin1')
  if (!text.startsWith('ISO-10303-21;') || !/END-ISO-10303-21;\s*$/.test(text)) return null
  const solids = (text.match(/^#\d+\s*=\s*(?:MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|FACETED_BREP)\s*\(/gm) || []).length
  const refs = new Map()
  for (const match of text.matchAll(/^#\d+\s*=\s*NEXT_ASSEMBLY_USAGE_OCCURRENCE\s*\(\s*'\d+'\s*,\s*'((?:[^']|'')*)'/gm)) {
    const ref = match[1].replaceAll("''", "'")
    refs.set(ref, (refs.get(ref) || 0) + 1)
  }
  return { solids, refs }
}

async function exportAssembly({ cli, project, text, dir, name, bare }) {
  const scratch = fs.mkdtempSync(path.join(dir, '.assembly-'))
  let prepared
  let reason = '本地模型准备失败，请核对工程的模型绑定。'
  try {
    const { prepareAssemblyBoard } = await import('./assembly-models.js')
    prepared = prepareAssemblyBoard({ cli, project, text, scratch })
    const { total, count, missing } = prepared
    if (!count) return { status: 'missing', total, count: 0, missing }
    const expected = new Map()
    for (const fp of children(parseSexpr(prepared.text), 'footprint')) {
      const models = children(fp, 'model')
      if (!models.length) continue
      const label = children(fp, 'property').find((node) => atom(node, 0) === 'Reference') ||
        children(fp, 'fp_text').find((node) => atom(node, 0) === 'reference')
      const ref = String(atom(label, 1) ?? '').trim()
      if (!ref || expected.has(ref) || atoms(child(fp, 'attr')).includes('dnp')) throw new Error('装配位号无效')
      expected.set(ref, models.length)
    }
    if (expected.size !== count || count + missing.length !== total) throw new Error('装配统计不一致')
    const models = fs.readdirSync(scratch).filter((file) => /\.step$/i.test(file)).sort()
      .map((file) => ({ file, sha256: digest(path.join(scratch, file)) }))
    const input = path.join(scratch, 'assembly.kicad_pcb')
    fs.writeFileSync(input, prepared.text, { flag: 'wx' })
    const checked = digest(input)
    reason = '装配转换未完成，请核对本地 STEP 模型是否可读。'
    await invoke(cli, ['pcb', 'export', 'step', '--no-dnp', '--output', 'assembled.step', 'assembly.kicad_pcb'], scratch, scratch)
    reason = '装配实体或位号未通过核对，请检查模型与封装的关联。'
    const assembled = path.join(scratch, 'assembled.step')
    const before = stepEvidence(bare)
    const after = stepEvidence(assembled)
    if (!before?.solids || !after || after.solids <= before.solids ||
        [...expected].some(([ref, n]) => after.refs.get(ref) !== n) || digest(input) !== checked ||
        models.some(({ file, sha256 }) => digest(path.join(scratch, file)) !== sha256)) {
      throw new Error('装配模型核对失败')
    }
    fs.renameSync(assembled, path.join(dir, name + '-装配模型.step'))
    return { status: 'exported', count, total, missing, models, boardSha256: checked }
  } catch {
    // 结构核对文件独立于制板输出。转换失败时只保留已核验的裸板，明确说明装配缺失。
    return { status: 'failed', count: 0, total: prepared?.total, missing: prepared?.missing || [], reason }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

async function exportChecked({ cli, boardFile, checkedBoard, text, dir, name, includeStep, verifyInputs, checkSchematic, workspace }) {
  const version = await invoke(cli, ['version'], dir)
  const major = Number(version.match(/^(\d+)\./)?.[1])
  if (!(major >= 9)) throw new Error('需要 KiCad 9 或更新版本，请检查本机安装。')
  const root = parseSexpr(text)
  if (root.name !== 'kicad_pcb') throw new Error('请选择有效的 .kicad_pcb 文件。')
  if (major < 10 && (child(root, 'zone') || children(root, 'footprint').some((fp) => child(fp, 'zone')))) {
    throw new Error('当前板包含铺铜。请使用 KiCad 10 或更新版本，在检查与导出时重新填充铺铜。')
  }
  const output = (file) => path.join(dir, file)
  const drcFile = output('设计规则检查.json')
  await invoke(cli, ['pcb', 'drc', '--format', 'json', '--severity-all', '--all-track-errors',
    ...(checkSchematic ? ['--schematic-parity'] : []),
    ...(major >= 10 ? ['--refill-zones', '--save-board'] : []), '--output', drcFile, checkedBoard], dir)
  // 重填会重写板文件。随后的每个制造步骤都必须继续使用这一版铜层与同一套规则。
  const checkedHash = digest(checkedBoard)
  verifyInputs(checkedHash)
  const drc = checkReport(drcFile, checkedBoard, checkSchematic)
  let erc = { status: 'no-schematic' }
  if (checkSchematic) {
    erc = await checkElectrical(checkedBoard, workspace, version, output('电气规则检查.json'))
    verifyInputs(checkedHash)
    assertDevicePins(schematicSources(checkedBoard))
  }
  const checkedText = fs.readFileSync(checkedBoard, 'utf8')
  const conflict = checkComponentPackages(parseKicadPcb(checkedText).pcb).find((item) => item.level === 'error')
  if (conflict) throw new Error('器件核对阻止制造导出。' + conflict.title + '。' + conflict.detail)
  const checkedRoot = parseSexpr(checkedText)
  const sourceZones = children(root, 'zone').filter((zone) => !child(zone, 'keepout')).length
  const filledZones = children(checkedRoot, 'zone').reduce((count, zone) => count + children(zone, 'filled_polygon').length, 0)
  if (sourceZones > 0 && filledZones === 0) throw new Error('KiCad 未生成已填充铺铜，已阻止制造导出。请在 PCB 编辑器中重填并保存后重试。')
  const layers = fabricationLayers(checkedRoot)
  const gerberDir = output('gerber') + path.sep
  async function generate(args) {
    await invoke(cli, ['pcb', 'export', ...args, checkedBoard], dir)
    verifyInputs(checkedHash)
  }
  await generate(['gerbers', '--no-protel-ext', '--layers', layers.join(','),
    ...(major >= 10 ? ['--check-zones'] : []), '--output', gerberDir])
  await generate(['drill', '--format', 'excellon', '--excellon-separate-th', '--output', gerberDir])
  const names = fs.readdirSync(gerberDir)
  if (names.filter((file) => /\.gbr$/i.test(file)).length !== layers.length) throw new Error('Gerber 导出层数与板文件不一致，请检查图层设置。')
  if (!names.some((file) => /\.drl$/i.test(file))) throw new Error('未生成 Excellon 钻孔文件，请检查钻孔设置。')
  await generate(['pos', '--format', 'csv', '--units', 'mm', '--side', 'both', '--exclude-dnp', '--output', output(name + '-坐标文件.csv')])
  fs.writeFileSync(output(name + '-物料清单.csv'), boardBom(checkedRoot))
  let assembly
  if (includeStep) {
    const bare = output(name + '-板级模型.step')
    await generate(['step', '--board-only', '--output', bare])
    assembly = await exportAssembly({ cli, project: path.dirname(boardFile), text: checkedText, dir, name, bare })
    verifyInputs(checkedHash)
  }
  return { engine: 'kicad', version, drc, erc, layers, assembly, checkedBoardSha256: checkedHash, zones: { source: sourceZones, filled: filledZones } }
}
