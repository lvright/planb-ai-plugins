// 所有输出都先在同级临时目录生成并校验，准备就绪后整体替换，避免多次导出混入旧层。
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { loadEngine } from './tscircuit.js'
import { alignGeneratedProject } from './generated-parity.js'
import { exportKicad, findKicadCli, schematicSources } from './fab-kicad.js'
import { generatedLibraryFiles } from './generated-libraries.js'

const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const stat = (file) => fs.lstatSync(file, { throwIfNoEntry: false })

const GERBER_LAYER_LABELS = {
  f_cu: '顶层铜', b_cu: '底层铜',
  f_mask: '顶层阻焊', b_mask: '底层阻焊',
  f_paste: '顶层锡膏', b_paste: '底层锡膏',
  f_silks: '顶层丝印', b_silks: '底层丝印',
  f_silkscreen: '顶层丝印', b_silkscreen: '底层丝印',
  f_fab: '顶层装配', b_fab: '底层装配',
  f_adhes: '顶层助焊胶', b_adhes: '底层助焊胶',
  edge_cuts: '板框外形',
}

function chineseGerberStem(file) {
  const stem = path.basename(file, path.extname(file))
  const known = stem.match(/(?:^|-)(F[._]Cu|B[._]Cu|In\d+[._]Cu|F[._]Mask|B[._]Mask|F[._]Paste|B[._]Paste|F[._]SilkS(?:creen)?|B[._]SilkS(?:creen)?|F[._]Fab|B[._]Fab|F[._]Adhes|B[._]Adhes|Edge[._]Cuts)$/i)
  if (known) {
    const layer = known[1].replace(/[._]/g, '_').toLowerCase()
    const inner = layer.match(/^in(\d+)_cu$/)
    if (inner) return '内层' + inner[1] + '铜'
    return GERBER_LAYER_LABELS[layer] || '制造层-' + known[1]
  }
  if (/\.drl$/i.test(file)) {
    if (/npth/i.test(stem)) return '非金属化孔'
    if (/pth/i.test(stem)) return '金属化孔'
    return '钻孔'
  }
  return stem
}

/** 把 Gerber 与钻孔文件改成中文主文件名，保留扩展名与文件内容。 */
function localizeGerberFiles(gerberDir) {
  const used = new Map()
  for (const file of fs.readdirSync(gerberDir)) {
    const ext = path.extname(file)
    if (!/\.(gbr|drl)$/i.test(ext)) continue
    const base = chineseGerberStem(file)
    const count = (used.get(base) || 0) + 1
    used.set(base, count)
    const target = base + (count > 1 ? '-' + count : '') + ext.toLowerCase()
    if (file === target) continue
    fs.renameSync(path.join(gerberDir, file), path.join(gerberDir, target))
  }
}

function readFile(file, maxMB = 32) {
  const info = stat(file)
  if (!info?.isFile() || !info.size || info.size > maxMB * 1024 * 1024) {
    const label = path.basename(file) === 'circuit.json' ? '工程的电路数据' : path.basename(file)
    throw new Error(label + ' 缺失、为空、不是普通文件或超过 ' + maxMB + ' MB。')
  }
  return fs.readFileSync(file)
}

function inside(workspace, target) {
  const rel = path.relative(workspace, target)
  if (path.isAbsolute(rel) || rel === '..' || rel.startsWith('..' + path.sep)) {
    throw new Error('制造工程越出当前工作区，已拒绝导出。')
  }
}

function selectBoard(projectDir, boardFile) {
  if (boardFile) {
    const file = path.resolve(projectDir, boardFile)
    if (path.dirname(file) !== projectDir || !/\.kicad_pcb$/i.test(file)) throw new Error('请选择工程目录内的 .kicad_pcb。')
    return file
  }
  const names = fs.readdirSync(projectDir).filter((name) => /\.kicad_pcb$/i.test(name))
  if (names.length !== 1) throw new Error('工程包含 ' + names.length + ' 块板，请明确指定要导出的 .kicad_pcb 路径。')
  return path.join(projectDir, names[0])
}

function sourceFiles(boardFile, native) {
  const files = [boardFile]
  if (native) {
    for (const ext of ['.kicad_pro', '.kicad_dru']) {
      const file = boardFile.replace(/\.kicad_pcb$/i, ext)
      if (stat(file)) files.push(file)
    }
    for (const file of schematicSources(boardFile)) files.push(file)
  } else {
    files.push(path.join(path.dirname(boardFile), 'circuit.json'))
  }
  files.push(...generatedLibraryFiles(path.dirname(boardFile)))
  return files.map((file) => ({ path: path.relative(path.dirname(boardFile), file).split(path.sep).join('/'), sha256: sha256(readFile(file)) }))
}

async function exportPrototype({ boardFile, text, dir, name, includeStep }) {
  const circuitFile = path.join(path.dirname(boardFile), 'circuit.json')
  let circuit
  try {
    circuit = JSON.parse(readFile(circuitFile, 24).toString('utf8'))
  } catch (error) {
    throw new Error('工程的电路数据缺失或无法读取，无法导出原型制造文件。请改用 KiCad 原生制造导出，或重新生成工程。')
  }
  if (!Array.isArray(circuit) || !circuit.length) throw new Error('工程的电路数据不完整，请重新生成工程。')
  const engine = await loadEngine()
  const converter = new engine.CircuitJsonToKicadPcbConverter(circuit)
  converter.runUntilFinished()
  // 历史工程保留转换器原文。新工程需执行与生成时相同的原理图对齐，仍然逐字核对整块板。
  const matches = (pcb) => pcb.replace(/\r\n/g, '\n') === text.replace(/\r\n/g, '\n')
  const raw = converter.getOutputString()
  if (!matches(raw)) {
    const schematic = new engine.CircuitJsonToKicadSchConverter(circuit)
    schematic.runUntilFinished()
    if (!matches(alignGeneratedProject(schematic.getOutputString(), raw).pcb)) {
      throw new Error('当前 PCB 与生成时的电路数据回算结果不一致，可能已编辑或重新布线。已阻止导出旧铜层；请提供 KiCad 便携运行时并改用原生制造导出。')
    }
  }
  const gerbers = engine.convertCircuitJsonToGerberFiles(circuit)
  for (const [file, content] of Object.entries(gerbers)) {
    if (!/^[\w.-]+\.(gbr|drl)$/i.test(file)) throw new Error('制造文件名无效。')
    fs.writeFileSync(path.join(dir, 'gerber', file), content)
  }
  const bomRows = await engine.convertCircuitJsonToBomRows({ circuitJson: circuit })
  fs.writeFileSync(path.join(dir, name + '-物料清单.csv'), engine.convertBomRowsToCsv(bomRows))
  fs.writeFileSync(path.join(dir, name + '-坐标文件.csv'), engine.convertCircuitJsonToPickAndPlaceCsv(circuit))
  if (includeStep) fs.writeFileSync(path.join(dir, name + '-板级模型.step'), await engine.circuitJsonToStep(circuit, {}))
  return { engine: 'prototype', drc: null }
}

function packageFiles(dir, name, includeStep, details) {
  const gerber = path.join(dir, 'gerber')
  return {
    gerber: fs.readdirSync(gerber).sort().map((file) => path.join(gerber, file)),
    bom: path.join(dir, name + '-物料清单.csv'),
    pnp: path.join(dir, name + '-坐标文件.csv'),
    ...(includeStep ? { step: path.join(dir, name + '-板级模型.step') } : {}),
    ...(details.assembly?.status === 'exported' ? { assembly: path.join(dir, name + '-装配模型.step') } : {}),
    ...(details.drc ? { drc: path.join(dir, '设计规则检查.json') } : {}),
    ...(details.erc?.status === 'checked' ? { erc: path.join(dir, '电气规则检查.json') } : {}),
    manifest: path.join(dir, '制造清单.json'),
    readme: path.join(dir, '制造说明.md'),
  }
}

function describeAssembly(assembly) {
  if (!assembly) return ''
  if (assembly.status === 'failed') return '仅导出裸板 STEP。' + assembly.reason
  if (!assembly.total) return '没有需装配的器件，仅导出裸板 STEP。'
  if (!assembly.count) return '未找到可用的器件模型，仅导出裸板 STEP。请在封装中绑定本地 STEP。'
  const covered = '装配 STEP 包含 ' + assembly.count + ' / ' + assembly.total + ' 个贴装位号。'
  return covered + (assembly.missing.length ? '未覆盖的器件不参与结构核对。' : '请复核器件朝向和安装高度。')
}

function finalizePackage(dir, files, name, details, sources) {
  const csvCount = (file) => readFile(file).toString('utf8').trim().split(/\r?\n/).length - 1
  const counts = { gerberFiles: files.gerber.length, bomRows: csvCount(files.bom), pnpRows: csvCount(files.pnp) }
  if (!files.gerber.some((file) => /\.gbr$/i.test(file))) throw new Error('未生成 Gerber 文件。')
  if (files.step) {
    const step = readFile(files.step, 256)
    if (!step.toString('ascii', 0, 32).startsWith('ISO-10303-21;')) throw new Error('STEP 文件头无效。')
    counts.stepBytes = step.length
  }
  const assemblySummary = describeAssembly(details.assembly)
  if (files.assembly) counts.assemblyBytes = readFile(files.assembly, 256).length
  const { erc } = details
  const summary = details.drc
    ? 'KiCad 命令行工具 ' + details.version + '，DRC 未报告错误或未连接，警告 ' + details.drc.warnings + ' 处，忽略规则 ' + details.drc.ignored.length + ' 项。' +
      (erc.status === 'checked'
        ? '原理图与 PCB 一致性检查未报告差异。ERC 检查 ' + erc.sheets + ' 页，错误 ' + erc.errors + ' 处，警告 ' + erc.warnings +
          ' 处，排除 ' + erc.excluded + ' 处，忽略规则 ' + erc.ignored.length + ' 项。请核对设计规则检查结果、电气规则检查结果和工程规则。'
        : '缺少同名原理图，仅检查板文件，未执行 ERC 和图板一致性检查。请核对设计规则检查结果和工程规则。')
    : '原型输出，仅核对了当前工程数据与板文件的一致性，未执行原生 DRC、ERC 和图板一致性检查。'
  const lines = [
    '# ' + name + ' · ' + (details.drc ? '原生制造文件' : '原型制造文件'),
    '', summary, '',
    '- Gerber 与钻孔文件见 gerber/，共 ' + counts.gerberFiles + ' 个文件。',
    '- 物料清单共 ' + counts.bomRows + ' 行，贴装坐标共 ' + counts.pnpRows + ' 行。',
    details.drc ? '- 物料清单取自板上封装，排除不贴装和未加入物料清单的器件。坐标为双面、毫米、板绝对原点，排除不贴装和未加入坐标文件的器件。' : '',
    files.step ? '- 板级模型仅用于结构检查，' + (details.drc ? '仅含裸板。' : '器件使用简化几何。') : '',
    ...(assemblySummary ? ['- ' + assemblySummary] : []),
    ...(details.assembly?.missing.length ? ['- 缺少可用模型的位号为 ' + details.assembly.missing.join('、') + '。'] : []),
    '- 输入与输出文件的校验信息见制造清单。',
    '', '投板前请复核原理图一致性、叠层、阻抗、孔位、装配方向和厂商工艺能力。',
  ]
  fs.writeFileSync(files.readme, lines.join('\n') + '\n')
  const outputs = Object.values(files).flat().filter((file) => file !== files.manifest).map((file) => {
    const data = readFile(file, 256)
    return { path: path.relative(dir, file).split(path.sep).join('/'), bytes: data.length, sha256: sha256(data) }
  })
  const manifest = { schema: 'planb-pcb/fab@1', generatedAt: new Date().toISOString(), ...details, sources, outputs }
  fs.writeFileSync(files.manifest, JSON.stringify(manifest, null, 2) + '\n')
  return { counts, summary, assemblySummary }
}

function publish(stage, target) {
  let previous
  if (stat(target)) {
    if (!stat(target).isDirectory()) throw new Error('fab 已存在且不是普通目录，请检查路径。')
    previous = target + '-previous-' + randomUUID().slice(0, 8)
    fs.renameSync(target, previous)
  }
  try { fs.renameSync(stage, target) } catch (error) {
    if (previous) fs.renameSync(previous, target)
    throw error
  }
  return previous
}

export async function exportFabrication(input) {
  const workspace = fs.realpathSync(input.workspace || input.projectDir)
  const projectDir = path.resolve(input.projectDir)
  inside(workspace, fs.realpathSync(projectDir))
  const boardFile = selectBoard(projectDir, input.boardFile)
  const selected = input.engine ?? (input.circuitJson ? 'prototype' : 'auto')
  if (!['auto', 'prototype', 'kicad'].includes(selected)) throw new Error('导出方式不受支持，请重新选择。')
  const cli = selected === 'prototype' ? null : findKicadCli(workspace)
  if (!cli && (selected === 'kicad' || !stat(path.join(projectDir, 'circuit.json')))) {
    throw new Error('原生制造导出需要 KiCad 9 或更新版本的命令行工具。请导入对应平台的完整 KiCad 便携运行时，或通过 PLANB_KICAD_CLI 指定可执行文件，也可以改用原型制造导出。')
  }
  const name = String(input.name || path.basename(boardFile, '.kicad_pcb')).normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 64)
  const includeStep = input.includeStep === true
  const sources = sourceFiles(boardFile, cli)
  const text = readFile(boardFile).toString('utf8')
  const dir = path.join(projectDir, 'fab')
  const stage = fs.mkdtempSync(path.join(projectDir, '.fab-'))
  try {
    fs.mkdirSync(path.join(stage, 'gerber'))
    const options = { cli, workspace, boardFile, text, name, includeStep, dir: stage }
    const details = await (cli ? exportKicad(options) : exportPrototype(options))
    localizeGerberFiles(path.join(stage, 'gerber'))
    const files = packageFiles(stage, name, includeStep, details)
    const result = finalizePackage(stage, files, name, details, sources)
    if (JSON.stringify(sources) !== JSON.stringify(sourceFiles(boardFile, cli))) {
      throw new Error('制造导出期间源文件发生变化，已取消发布。请保存后重新导出。')
    }
    const previous = publish(stage, dir)
    return { ...result, ...details, dir, previous, files: packageFiles(dir, name, includeStep, details) }
  } finally {
    fs.rmSync(stage, { recursive: true, force: true })
  }
}

export function fabDeliverables(result) {
  const { files, engine } = result
  const label = engine === 'prototype' ? '原型导出 · ' : '原生导出 · '
  return [
    [files.assembly, '装配模型（' + (result.assembly?.count || 0) + ' / ' + (result.assembly?.total || 0) + ' 个贴装位号）'],
    [files.step, '板级模型（结构核对用）'],
    [files.bom, '物料清单'],
    [files.pnp, '贴装坐标表'],
    [files.gerber.find((file) => /\.gbr$/i.test(file)), 'Gerber 与钻孔文件（见 fab/gerber/）'],
    [files.drc, '设计规则检查结果'],
    [files.erc, '电气规则检查结果'],
    [files.manifest, '制造文件清单'],
    [files.readme, '制造说明'],
  ].filter(([file]) => file).map(([file, description]) => ({
    id: 'pcb-fab-' + randomUUID(), name: path.basename(file), path: file, kind: 'other',
    size: fs.statSync(file).size, createdAt: Date.now(), description: label + description,
  }))
}

export const FAB_DEFINITION = {
  name: 'pcb_fab_export',
  description: '导出当前 PCB 的 Gerber、钻孔、物料清单、贴装坐标和制造说明至 fab/，文件名均为中文（制造说明.md、物料清单、设计规则检查结果、制造清单等）。原生 DRC、ERC 发现错误、未连接、关键规则违规或与同名原理图不一致时停止。无同名原理图时仅校验板。缺少 KiCad 命令行工具时，仅为与当前工程数据一致的工程导出原型制造文件。投板前仍需复核。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工作区内的工程目录、.kicad_pro 或 .kicad_pcb。可省略以自动选择 pcb/ 下的唯一工程。' },
      engine: { type: 'string', enum: ['auto', 'kicad', 'prototype'], description: '默认 auto。原生制造必须用 kicad，prototype 为未运行原生 DRC 和 ERC 的原型。' },
      name: { type: 'string', description: '可选，覆盖物料清单、贴装坐标与板级模型的文件名前缀，建议用中文命名。' },
      step: { type: 'boolean', description: '导出板级 STEP。原生导出保留裸板，并为具备可用本地模型的器件额外导出装配 STEP，注明位号覆盖情况。默认关闭。' },
    },
    additionalProperties: false,
  },
}

function projectPath(workspace, raw) {
  if (raw) {
    const file = path.resolve(workspace, raw)
    if (!stat(file)) throw new Error('找不到工程，请检查 project 指定的路径。')
    inside(fs.realpathSync(workspace), fs.realpathSync(file))
    if (stat(file)?.isDirectory()) return { projectDir: file }
    if (!stat(file)?.isFile() || !/\.kicad_(pcb|pro)$/i.test(file)) throw new Error('请选择 .kicad_pro、.kicad_pcb 或工程目录。')
    return { projectDir: path.dirname(file), boardFile: file.replace(/\.kicad_pro$/i, '.kicad_pcb') }
  }
  const root = path.join(workspace, 'pcb')
  const candidates = stat(root)?.isDirectory()
    ? fs.readdirSync(root).map((name) => path.join(root, name)).filter((dir) => stat(dir)?.isDirectory() && fs.readdirSync(dir).some((file) => /\.kicad_pcb$/i.test(file)))
    : []
  if (candidates.length !== 1) throw new Error('工作区里找到 ' + candidates.length + ' 个工程，请指定要导出的板文件。')
  return { projectDir: candidates[0] }
}

export async function runFabExport(args, runCtx) {
  const started = Date.now()
  if (!runCtx?.workspacePath) throw new Error('缺少会话工作区，无法导出制造文件。')
  const workspace = path.resolve(runCtx.workspacePath)
  const source = projectPath(workspace, String(args.project || '').trim())
  const result = await exportFabrication({ ...source, workspace, name: args.name, includeStep: args.step, engine: args.engine })
  const files = fabDeliverables(result)
  const output = [
    '## ' + (result.drc ? '原生' : '原型') + '制造文件已导出 · ' + path.relative(fs.realpathSync(workspace), fs.realpathSync(result.dir)),
    '', result.summary,
    'Gerber/Excellon ' + result.counts.gerberFiles + ' 个文件，BOM ' + result.counts.bomRows + ' 行，坐标 ' + result.counts.pnpRows + ' 行。' + (result.files.step ? '含板级 STEP。' : ''),
    ...(result.assemblySummary ? [result.assemblySummary] : []),
    result.previous ? '上次输出已保留在 ' + path.basename(result.previous) + '。' : '',
    '投板前仍需复核原理图一致性、叠层、阻抗、装配与厂商工艺能力。',
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
}
