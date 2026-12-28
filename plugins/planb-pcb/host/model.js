/**
 * 工程模型装配：把原生工程文件解析结果拼成页面与工具共用的 PcbProjectModel。
 *
 * 只做编排与聚合，具体记录解析在各领域模块里：PCB 交给 kicad-pcb，原理图与 BOM 交给
 * kicad-schematic/bom，规则归 checks/quote。任何单文件解析失败都不应让整个工程失败：
 * 缺 PCB 或原理图时降级输出并写入 warnings。
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { parseKicadPcb } from './kicad-pcb.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { parseKicadPro, findKiCadProjects } from './kicad-project.js'
import { findEprj3Projects, parseEprj3Project, resolveEprj3Target } from './eprj3/read.js'
import { buildBom, duplicateSymbolRefs } from './bom.js'
import { checkPcb } from './pcb-checks.js'
import { checkBoardEdges } from './edge-checks.js'
import { devicePinIssues } from './device-pins.js'
import { buildQuote, quoteInputsFromModel } from './quote.js'
import { schematicSources } from './fab-kicad.js'
import { nativeRevision } from './native-erc.js'
import { mergeKiCadDrc, readKiCadDrcReport } from './drc-report.js'
import { stackupChecks } from './stackup-checks.js'
import { layoutQualityChecks } from './layout-quality.js'

export const SCHEMA = 'planb-pcb/project@1'
const MAX_FILE_BYTES = 32 * 1024 * 1024
const MAX_ITEMS = 300000
const MAX_WARNINGS = 200

function readText(file, label) {
  const stat = fs.statSync(file)
  if (stat.size > MAX_FILE_BYTES) throw new Error(label + ' 超过 ' + MAX_FILE_BYTES + ' 字节上限，已拒绝读取。')
  return fs.readFileSync(file, 'utf8')
}

function pushWarnings(target, list) {
  if (typeof list === 'string') list = [list]
  if (!Array.isArray(list)) return
  for (const item of list) {
    if (!item || target.length >= MAX_WARNINGS) continue
    const text = String(item).slice(0, 200)
    if (!target.includes(text)) target.push(text)
  }
}

/** 扫描工作区里的工程；返回可直接展示的列表。 */
export function scanWorkspace(workspace) {
  if (!workspace) throw new Error('缺少工作区路径，无法扫描工程。')
  const projects = findKiCadProjects(workspace).map((item) => ({
    ...item,
    kind: 'kicad',
    hasBoard: Boolean(item.boardFile),
    hasSchematic: Array.isArray(item.schematicFiles) && item.schematicFiles.length > 0,
  }))
  const eprj3 = findEprj3Projects(workspace).map((item) => ({
    name: item.name,
    dir: item.dir,
    kind: 'eprj3',
    proFile: item.indexFile,
    boardFile: '',
    schematicFiles: [],
    indexFile: item.indexFile,
    hasBoard: true,
    hasSchematic: true,
  }))
  return [...projects, ...eprj3].sort((left, right) => (left.name !== right.name ? (left.name < right.name ? -1 : 1) : left.dir < right.dir ? -1 : 1))
}

/**
 * 把工具/HTTP 传入的工程路径解析成 { targetPath, kind, dir, name }。
 * 接受 .kicad_pro / .kicad_pcb / .kicad_sch，或一个包含这些文件的目录。
 */
export function resolveProjectTarget(workspace, input) {
  const raw = String(input || '').trim()
  if (!raw) throw new Error('缺少工程路径，请指定工程文件或工程目录。')
  const absolute = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(workspace, raw)
  let stat
  try {
    stat = fs.statSync(absolute)
  } catch {
    throw new Error('找不到工程路径：' + raw)
  }
  if (stat.isDirectory()) {
    const entries = fs.readdirSync(absolute, { withFileTypes: true })
    const pick = (ext) => entries.find((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(ext))
    const pro = pick('.kicad_pro')
    const pcb = pick('.kicad_pcb')
    const sch = pick('.kicad_sch')
    if (!pro && !pcb && !sch) {
      const target = resolveEprj3Target(absolute)
      if (!target) throw new Error('目录里没有可识别的 PCB 工程（KiCad 工程或立创EDA 专业版工程）：' + raw)
      return { targetPath: target.indexFile, indexFile: target.indexFile, kind: 'eprj3', dir: target.dir, name: target.name }
    }
    const name = (pro || pcb || sch).name.replace(/\.kicad_(pro|pcb|sch)$/i, '')
    return { targetPath: path.join(absolute, (pro || pcb || sch).name), kind: pro ? 'pro' : pcb ? 'pcb' : 'sch', dir: absolute, name }
  }
  const ext = path.extname(absolute).toLowerCase()
  if (['.eprj3', '.esch2', '.epcb2'].includes(ext)) {
    const target = resolveEprj3Target(absolute)
    if (!target) throw new Error('找不到立创EDA 专业版工程文件（应与原理图、PCB 目录同级）：' + raw)
    return { targetPath: target.indexFile, indexFile: target.indexFile, kind: 'eprj3', dir: target.dir, name: target.name }
  }
  if (!['.kicad_pro', '.kicad_pcb', '.kicad_sch'].includes(ext)) {
    throw new Error('只支持 KiCad 工程文件、立创EDA 专业版工程文件或工程目录：' + raw)
  }
  return { targetPath: absolute, kind: ext.slice(6), dir: path.dirname(absolute), name: path.basename(absolute, ext) }
}

function findSiblings(dir, name) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  const find = (ext) => files.find((file) => file.toLowerCase() === (name + ext).toLowerCase() && fs.statSync(path.join(dir, file)).isFile())
  return { proFile: find('.kicad_pro'), boardFile: find('.kicad_pcb'), schematicFiles: files.filter((file) => file.toLowerCase().endsWith('.kicad_sch') && fs.statSync(path.join(dir, file)).isFile()).sort() }
}

export function aggregateChecks(model, options = {}) {
  const positive = (n, fallback) => Number.isFinite(n) && n > 0 ? n : fallback
  const rules = {
    assemblyProfile: options.assemblyProfile === 'machine' ? 'machine' : 'hand',
    minTraceWidthMm: positive(options.minTraceWidthMm, 0.15),
    minDrillMm: positive(options.minDrillMm, 0.2),
    minClearanceMm: positive(options.minClearanceMm, 0.15),
    minViaPadClearanceMm: positive(options.minViaPadClearanceMm, 0.25),
    minTracePadClearanceMm: positive(options.minTracePadClearanceMm, 0.2),
    connectorReworkClearanceMm: positive(options.connectorReworkClearanceMm, 2),
    minAnnularRingMm: positive(options.minAnnularRingMm, 0.1),
    minEdgeClearanceMm: positive(options.minEdgeClearanceMm, 0.3),
    maxBoardMm: positive(options.maxBoardMm, 600),
  }
  const items = []
  const pcbResult = (model.board && model.pcb) ? checkPcb(model, rules) : { items: [], summary: {} }
  for (const item of pcbResult.items || []) items.push(item)
  const edge = checkBoardEdges(model, rules.minEdgeClearanceMm)
  items.push(...edge.items)
  const stackup = stackupChecks(model)
  items.push(...stackup.items)
  const layout = layoutQualityChecks(model)
  items.push(...layout.items)
  const coverage = { ...pcbResult.coverage, edgeComplete: edge.complete }
  if (!edge.complete || !model.board || model.pcb?.truncated) coverage.complete = false
  if (model.project?.sourceFormat === 'eprj3' && model.board && !model.project.boardRevision) {
    coverage.complete = false
    items.push({ id: 'eprj3-partial', level: 'warn', title: '立创工程只读，检查范围有限',
      detail: model.project.warnings[0] || '请在原生编辑器中核对完整工程。', refs: [] })
  }
  if (model.pcb?.truncated) items.push({ id: 'board-truncated', level: 'error', title: '板数据不完整', detail: '图元超过预览上限，请在原生工程中运行完整检查。', refs: [] })

  const symbols = model.schematicPages?.flatMap((page) => page.schematic.symbols) || model.schematic?.symbols || []
  for (const page of model.schematicPages || [{ schematic: model.schematic }]) {
    items.push(...devicePinIssues(page.schematic, model.pcb, page.relative))
  }
  for (const ref of duplicateSymbolRefs(symbols)) {
    items.push({ id: 'dup-ref-' + ref, level: 'error', title: '位号重复', detail: '位号 ' + ref + ' 在原理图中出现多次，BOM 与装配会指向同一位置。', refs: [ref] })
  }
  const bom = model.bom || { rows: [] }
  for (const row of bom.rows || []) {
    if (row.value === '?' && !row.dnp) {
      items.push({ id: 'unknown-part-' + row.refs.join('_'), level: 'warn', title: '器件值或型号未指定',
        detail: row.refs.join('、') + ' 缺少器件值，请按实际料号核对引脚定义和封装。', refs: row.refs })
    }
    if (!row.footprint && row.onBoard !== false) {
      items.push({ id: 'missing-footprint-' + (row.refs || []).join('_'), level: 'warn', title: 'BOM 行缺封装', detail: '值 ' + (row.value || '-') + '（' + (row.refs || []).join('、') + '）没有封装，无法核对 PCB 焊盘。', refs: row.refs || [] })
    }
  }
  if (!symbols.length) items.push({ id: 'no-schematic', level: 'info', title: '没有原理图数据', detail: '工程里没有可解析的原理图，BOM 与位号检查跳过。', refs: [] })
  if (!model.board || !model.board.bbox) items.push({ id: 'no-board', level: 'error', title: '没有 PCB 数据', detail: '工程里没有可解析的 PCB 文件，板框与网络检查跳过。', refs: [] })

  const summary = { error: 0, warn: 0, info: 0 }
  const order = { error: 0, warn: 1, info: 2 }
  items.sort((a, b) => (order[a.level] ?? 3) - (order[b.level] ?? 3))
  for (const item of items) summary[item.level] = (summary[item.level] || 0) + 1
  return { items, summary, rules, coverage, airwires: pcbResult.airwires || [], dfm: pcbResult.dfm || null, stackup: stackup.meta, layout: layout.meta }
}

function buildNets(pcb) {
  // 同一焊盘号在多层重复出现时只保留一条引脚记录，避免网络表与页面高亮重复。
  const nets = []
  for (const net of (pcb && pcb.nets) || []) {
    const seen = new Set()
    const pins = []
    for (const pin of (pcb && pcb.pins) || []) {
      if (pin.net !== net.name) continue
      const key = String(pin.ref) + '.' + String(pin.pin)
      if (seen.has(key)) continue
      seen.add(key)
      pins.push({ ref: pin.ref, pin: pin.pin })
    }
    nets.push({ name: net.name, id: net.id, padCount: net.padCount, pinCount: pins.length || net.padCount || 0, pins })
  }
  return nets.sort((a, b) => (b.pinCount || 0) - (a.pinCount || 0))
}

// 原理图符号经常只填了值、没有封装字段，但板上的同一位号已经有真实封装。
// BOM、装配检查和项目同步都应优先采用板上封装，避免把“原理图缺字段”误报成“无法核对焊盘”。
export function fillFootprintsFromBoard(symbols, footprints) {
  const byRef = new Map()
  for (const footprint of footprints || []) {
    const ref = String(footprint?.ref || '').trim()
    if (!ref || ref.startsWith('#') || ref.includes('?')) continue
    byRef.set(ref, byRef.has(ref) ? null : footprint)
  }
  for (const symbol of symbols || []) {
    if (!symbol || !symbol.ref || symbol.footprint || symbol.onBoard === false) continue
    const footprint = byRef.get(String(symbol.ref).trim())
    if (!footprint?.libId || footprint.boardOnly) continue
    symbol.footprint = footprint.libId
    symbol.footprintSource = 'board'
  }
}

function assemblyRevision(model) {
  const hash = createHash('sha256')
  hash.update(model.project.boardRevision || JSON.stringify(model.pcb.items.filter(item => item.t === 'pad')))
  return hash.update(JSON.stringify(model.pcb.footprints)).digest('hex')
}

function projectBom(symbols, pcb, board) {
  const bom = buildBom(symbols, { pcb: board ? pcb : null, hasSchematic: symbols.length > 0 })
  // 装配预览遵从原理图的不装标记，板文件原值仍保留用于追查两者差异。
  const omitted = new Set(bom.audit.filter((row) => row.canLocate && row.dnp).map((row) => row.ref))
  for (const fp of pcb.footprints || []) {
    if (!fp.dnp && omitted.has(String(fp.ref || '').trim())) fp.schematicDnp = true
  }
  return bom
}

/** eprj3 工程的模型装配：解析结果与 KiCad 路径共用 BOM、检查与报价。 */
function loadEprj3Model(target, options = {}) {
  const warnings = []
  const indexFile = target.indexFile || target.targetPath
  let parsed
  try {
    parsed = parseEprj3Project(indexFile)
  } catch (error) {
    throw new Error('立创EDA 专业版工程解析失败，请检查工程文件是否完整。')
  }
  pushWarnings(warnings, parsed.warnings)
  const symbols = Array.isArray(parsed.symbols) ? parsed.symbols : []
  const files = parsed.files || { pcb: [], schematics: [] }
  const pcb = parsed.pcb && Array.isArray(parsed.pcb.items) ? parsed.pcb : { items: [], footprints: [], nets: [], pins: [] }
  if (pcb.items.length > MAX_ITEMS) {
    pcb.truncated = true
    pcb.items = pcb.items.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['图元数量超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }
  const schematic = parsed.schematic && Array.isArray(parsed.schematic.items) ? parsed.schematic : { bbox: null, items: [], sheets: [], symbols: [] }
  if (schematic.items.length > MAX_ITEMS) {
    schematic.items = schematic.items.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['原理图图元数量超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }
  if (!symbols.length) pushWarnings(warnings, '原理图里没有可识别的器件位号，BOM 与位号检查跳过。')
  if (!parsed.board) pushWarnings(warnings, '工程里没有可解析的 PCB 文件，板框与网络检查跳过。')
  fillFootprintsFromBoard(schematic.symbols, pcb.footprints)
  fillFootprintsFromBoard(symbols, pcb.footprints)
  const model = {
    schema: SCHEMA,
    generatedAt: Date.now(),
    project: {
      name: target.name || parsed.name,
      title: parsed.title || '',
      dir: target.dir,
      proFile: parsed.indexFile,
      boardFile: files.pcb[0] || '',
      boardRevision: pcb.truncated ? undefined : parsed.routing?.revision,
      routingOrigin: parsed.routing ? { minX: parsed.routing.minX, maxY: parsed.routing.maxY } : undefined,
      schematicFiles: files.schematics,
      generator: parsed.board ? parsed.board.generator : '',
      formatVersion: parsed.board ? parsed.board.formatVersion : '',
      sourceFormat: 'eprj3',
      warnings: [],
    },
    board: parsed.board,
    pcb,
    schematic,
    bom: projectBom(symbols, pcb, parsed.board),
    nets: buildNets(pcb),
  }
  model.project.warnings = warnings.slice(0, MAX_WARNINGS)

  model.checks = aggregateChecks(model, options)
  if (options.drcReportPath) {
    try {
      mergeKiCadDrc(model, readKiCadDrcReport(String(options.drcReportPath)))
    } catch (error) {
      pushWarnings(model.project.warnings, ['KiCad DRC 报告未合并：' + (error && error.message ? error.message : String(error))])
    }
  }

  try {
    if (model.board && model.board.bbox && model.board.bbox.w > 0 && model.board.bbox.h > 0) {
      const inputs = { ...quoteInputsFromModel(model), qty: options.qty, layers: model.board.copperLayerCount || options.layers }
      for (const key of Object.keys(inputs)) if (inputs[key] === undefined || inputs[key] === null) delete inputs[key]
      model.quote = buildQuote(inputs, { currency: options.currency })
    }
  } catch (error) {
      pushWarnings(model.project.warnings, ['报价估算未完成，请核对板框与工艺参数。'])
  }
  if (model.board && !model.pcb.truncated && model.project.boardFile) {
    model.project.assemblyRevision = assemblyRevision(model)
  }
  return model
}

/**
 * 读取并装配一个工程。
 * @param {{ targetPath: string, dir: string, name: string, kind: string }} target resolveProjectTarget 的结果
 * @param {Record<string, unknown>} [options] { qty, layers, currency, minTraceWidthMm, minDrillMm, maxBoardMm, parseSchematic }
 */
export function loadProjectModel(target, options = {}) {
  if (target && target.kind === 'eprj3') return loadEprj3Model(target, options)
  const warnings = []
  const siblings = findSiblings(target.dir, target.name)
  const proFile = siblings.proFile ? path.join(target.dir, siblings.proFile) : target.kind === 'pro' ? target.targetPath : undefined
  const boardFile = siblings.boardFile ? path.join(target.dir, siblings.boardFile) : target.kind === 'pcb' ? target.targetPath : undefined
  let schematicFiles = siblings.schematicFiles.map((file) => path.join(target.dir, file))
  const schematicRoot = schematicFiles.find((file) => path.basename(file).toLowerCase() === target.name.toLowerCase() + '.kicad_sch')
  const pages = []
  const instances = new Map()
  let hierarchy = false
  let revision
  if (schematicRoot) {
    try {
      const links = new Map()
      const files = schematicSources(schematicRoot, (sheet) => links.set(sheet.file, sheet.links))
      const visit = (file) => {
        const count = instances.get(file) || 0
        if (count >= 2) return
        instances.set(file, count + 1)
        for (const link of links.get(file) || []) visit(link.file)
      }
      visit(schematicRoot)
      if (files.length) {
        hierarchy = files.length > 1
        schematicFiles = files
        revision = nativeRevision({ dir: target.dir, schematicRoot, boardFile, proFile })
      }
    } catch (error) {
      schematicFiles = [schematicRoot]
      pushWarnings(warnings, '层次原理图当前只读，请在原生编辑器中核对工程结构。')
    }
  }

  let pro = { meta: {}, stackup: [], warnings: [] }
  if (proFile) {
    try { pro = parseKicadPro(readText(proFile, '工程文件')) } catch (error) { pushWarnings(warnings, ['工程文件无法读取，已按其余数据继续。']) }
  }
  pushWarnings(warnings, pro.warnings)

  let board = null
  let boardRevision
  let pcb = { items: [], footprints: [], nets: [], pins: [] }
  if (boardFile) {
    try {
      const text = readText(boardFile, 'PCB 文件')
      const parsed = parseKicadPcb(text)
      boardRevision = createHash('sha256').update(text).digest('hex')
      board = parsed.board
      pcb = parsed.pcb
      pushWarnings(warnings, parsed.warnings)
    } catch (error) {
      pushWarnings(warnings, ['PCB 文件无法解析，已跳过板级检查。'])
    }
  }

  const symbols = []
  let schematic = { bbox: null, items: [], sheets: [], symbols: [] }
  let schematicRevision
  for (let index = 0; index < schematicFiles.length; index++) {
    try {
      const text = readText(schematicFiles[index], '原理图文件')
      const parsed = parseKicadSchematic(text)
      pushWarnings(warnings, parsed.warnings)
      if (index === 0) schematic = parsed.schematic
      if (hierarchy) {
        const file = schematicFiles[index]
        const relative = path.relative(target.dir, file).split(path.sep).join('/')
        const shared = instances.get(file) > 1
        const content = parsed.schematic
        const editable = revision && !content.hasBus && !shared && content.items.length <= MAX_ITEMS
        const hash = createHash('sha256').update(text).digest('hex')
        pages.push({ file, relative, hash, shared, editable: Boolean(editable), schematic: content })
      }
      if (revision && siblings.schematicFiles.length === 1 && schematicFiles.length === 1 && !schematic.hasBus && !schematic.sheets.some((sheet) => 'file' in sheet) &&
          schematic.items.length <= MAX_ITEMS && fs.lstatSync(schematicFiles[index]).isFile() &&
          path.basename(schematicFiles[index]).toLowerCase() === target.name.toLowerCase() + '.kicad_sch') {
        schematicRevision = createHash('sha256').update(text).digest('hex')
      }
      for (const symbol of (parsed.schematic && parsed.schematic.symbols) || []) symbols.push(symbol)
    } catch (error) {
      pushWarnings(warnings, ['原理图解析失败（' + path.basename(schematicFiles[index]) + '），已跳过原理图相关检查。'])
    }
  }
  if (hierarchy && (pages.length !== schematicFiles.length || pages.reduce((sum, page) => sum + page.schematic.items.length, 0) > MAX_ITEMS)) {
    pages.length = 0
    revision = undefined
    pushWarnings(warnings, '子图解析失败或整套图元超过预览上限，已停用多页编辑。')
  }
  if (pages.some((page) => page.shared)) pushWarnings(warnings, '复用子图按文件展示，位号和 BOM 请用原生实例网表复核。')
  if (siblings.schematicFiles.length > 1 && !hierarchy) pushWarnings(warnings, '同目录含多份独立原理图，未关联页面不参与编辑。')

  if (board && Array.isArray(pro.stackup) && pro.stackup.length) {
    const thicknessByName = new Map()
    for (const layer of pro.stackup) if (layer && layer.name) thicknessByName.set(layer.name, layer)
    if (board.stackup) board.stackup = board.stackup.map((layer) => ({ ...layer, ...(thicknessByName.get(layer.name) || {}) }))
    else board.stackup = pro.stackup
  }

  const items = (pcb && Array.isArray(pcb.items)) ? pcb.items : []
  if (items.length > MAX_ITEMS) {
    pcb.truncated = true
    pcb.items = items.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['图元数量 ' + items.length + ' 超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }
  const schItems = (schematic && Array.isArray(schematic.items)) ? schematic.items : []
  if (schItems.length > MAX_ITEMS) {
    schematic.items = schItems.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['原理图图元数量 ' + schItems.length + ' 超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }

  // 工程标题优先取工程文件；缺省时回退到原理图 title_block（部分工程只把标题写在图纸里）。
  let schematicTitle = ''
  if ((!pro.meta || !pro.meta.title) && schematicFiles.length) {
    try {
      const head = readText(schematicFiles[0], '原理图文件').slice(0, 8192)
      const match = /\(title_block[\s\S]{0,4000}?\(title\s+"([^"]*)"\)/.exec(head)
      if (match && match[1]) schematicTitle = match[1].trim()
    } catch (error) {
      schematicTitle = ''
    }
  }
  fillFootprintsFromBoard(schematic.symbols, pcb.footprints)
  for (const page of pages) fillFootprintsFromBoard(page.schematic.symbols, pcb.footprints)
  fillFootprintsFromBoard(symbols, pcb.footprints)
  const bom = projectBom(symbols, pcb, board)
  const model = {
    schema: SCHEMA,
    generatedAt: Date.now(),
    project: {
      name: target.name,
      title: (pro.meta && (pro.meta.title || pro.meta.projectName)) || schematicTitle,
      dir: target.dir,
      proFile: proFile || '',
      boardFile: boardFile || '',
      boardRevision: pcb.truncated ? undefined : boardRevision,
      schematicRevision,
      schematicRoot,
      nativeRevision: revision,
      schematicFiles,
      generator: board && board.generator ? board.generator : '',
      formatVersion: board && board.formatVersion ? board.formatVersion : '',
      warnings: [],
    },
    board,
    pcb: { ...pcb, nets: (pcb && pcb.nets) || [], pins: (pcb && pcb.pins) || [], footprints: (pcb && pcb.footprints) || [] },
    schematic,
    schematicPages: pages.length ? pages : undefined,
    bom,
    nets: buildNets(pcb),
  }
  pushWarnings(warnings, pro.warnings)
  model.project.warnings = warnings.slice(0, MAX_WARNINGS)

  model.checks = aggregateChecks(model, options)

  if (options.drcReportPath) {
    try {
      mergeKiCadDrc(model, readKiCadDrcReport(String(options.drcReportPath)))
    } catch (error) {
      pushWarnings(model.project.warnings, ['KiCad DRC 报告未合并：' + (error && error.message ? error.message : String(error))])
    }
  }

  try {
    if (model.board && model.board.bbox && model.board.bbox.w > 0 && model.board.bbox.h > 0) {
      const inputs = { ...quoteInputsFromModel(model), qty: options.qty, layers: model.board.copperLayerCount || options.layers }
      for (const key of Object.keys(inputs)) if (inputs[key] === undefined || inputs[key] === null) delete inputs[key]
      model.quote = buildQuote(inputs, { currency: options.currency })
    }
  } catch (error) {
    pushWarnings(model.project.warnings, ['报价估算未完成，请核对板框与工艺参数。'])
  }
  if (model.board && !model.pcb.truncated && model.project.boardFile) {
    model.project.assemblyRevision = assemblyRevision(model)
  }
  return model
}
