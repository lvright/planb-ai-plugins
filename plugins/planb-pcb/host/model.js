/**
 * 工程模型装配：把原生工程文件解析结果拼成页面与工具共用的 PcbProjectModel。
 *
 * 只做编排与聚合，具体记录解析在各领域模块里：PCB 交给 kicad-pcb，原理图与 BOM 交给
 * kicad-schematic/bom，规则归 checks/quote。任何单文件解析失败都不应让整个工程失败：
 * 缺 PCB 或原理图时降级输出并写入 warnings。
 */
import fs from 'node:fs'
import path from 'node:path'
import { parseKicadPcb } from './kicad-pcb.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { parseKicadPro, findKiCadProjects } from './kicad-project.js'
import { findEprj3Projects, parseEprj3Project, resolveEprj3Target } from './eprj3/read.js'
import { buildBom } from './bom.js'
import { checkPcb } from './pcb-checks.js'
import { buildQuote, quoteInputsFromModel } from './quote.js'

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
  if (!raw) throw new Error('缺少工程路径（.kicad_pro / .kicad_pcb / .kicad_sch 或工程目录）。')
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
      if (!target) throw new Error('目录里没有 .kicad_pro / .kicad_pcb / .kicad_sch / .eprj3：' + raw)
      return { targetPath: target.indexFile, indexFile: target.indexFile, kind: 'eprj3', dir: target.dir, name: target.name }
    }
    const name = (pro || pcb || sch).name.replace(/\.kicad_(pro|pcb|sch)$/i, '')
    return { targetPath: path.join(absolute, (pro || pcb || sch).name), kind: pro ? 'pro' : pcb ? 'pcb' : 'sch', dir: absolute, name }
  }
  const ext = path.extname(absolute).toLowerCase()
  if (['.eprj3', '.esch2', '.epcb2'].includes(ext)) {
    const target = resolveEprj3Target(absolute)
    if (!target) throw new Error('找不到 .eprj3 工程索引（索引文件应与 sch/、pcb/ 同级）：' + raw)
    return { targetPath: target.indexFile, indexFile: target.indexFile, kind: 'eprj3', dir: target.dir, name: target.name }
  }
  if (!['.kicad_pro', '.kicad_pcb', '.kicad_sch'].includes(ext)) {
    throw new Error('只支持 .kicad_pro / .kicad_pcb / .kicad_sch / .eprj3 或工程目录：' + raw)
  }
  return { targetPath: absolute, kind: ext.slice(6), dir: path.dirname(absolute), name: path.basename(absolute, ext) }
}

function findSiblings(dir, name) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  const find = (ext) => files.find((file) => file.toLowerCase() === (name + ext).toLowerCase() && fs.statSync(path.join(dir, file)).isFile())
  return { proFile: find('.kicad_pro'), boardFile: find('.kicad_pcb'), schematicFiles: files.filter((file) => file.toLowerCase().endsWith('.kicad_sch') && fs.statSync(path.join(dir, file)).isFile()).sort() }
}

function refsFromSymbols(symbols) {
  const seen = new Map()
  const duplicates = new Set()
  for (const symbol of symbols || []) {
    const ref = symbol && symbol.ref
    if (!ref || ref.startsWith('#')) continue
    if (seen.has(ref)) duplicates.add(ref)
    seen.set(ref, symbol)
  }
  return { refs: [...seen.keys()], duplicates: [...duplicates] }
}

function aggregateChecks(model, options) {
  const items = []
  const pcbResult = (model.board && model.pcb) ? checkPcb(model, options) : { items: [], summary: {} }
  for (const item of pcbResult.items || []) items.push(item)

  const symbols = (model.schematic && model.schematic.symbols) || []
  const { duplicates } = refsFromSymbols(symbols)
  for (const ref of duplicates) {
    items.push({ id: 'dup-ref-' + ref, level: 'error', title: '位号重复', detail: '位号 ' + ref + ' 在原理图中出现多次，BOM 与装配会指向同一位置。', refs: [ref] })
  }
  const bom = model.bom || { rows: [] }
  for (const row of bom.rows || []) {
    if (!row.footprint) {
      items.push({ id: 'missing-footprint-' + (row.refs || []).join('_'), level: 'warn', title: 'BOM 行缺封装', detail: '值 ' + (row.value || '-') + '（' + (row.refs || []).join('、') + '）没有封装字段，无法核对 PCB 焊盘。', refs: row.refs || [] })
    }
  }
  if (!symbols.length) items.push({ id: 'no-schematic', level: 'info', title: '没有原理图数据', detail: '工程里没有可解析的 .kicad_sch，BOM 与位号检查跳过。', refs: [] })
  if (!model.board || !model.board.bbox) items.push({ id: 'no-board', level: 'error', title: '没有 PCB 数据', detail: '工程里没有可解析的 .kicad_pcb，板框与网络检查跳过。', refs: [] })

  const summary = { error: 0, warn: 0, info: 0 }
  const order = { error: 0, warn: 1, info: 2 }
  items.sort((a, b) => (order[a.level] ?? 3) - (order[b.level] ?? 3))
  for (const item of items) summary[item.level] = (summary[item.level] || 0) + 1
  return { items, summary }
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

/** eprj3 工程的模型装配：解析结果与 KiCad 路径共用 BOM、检查与报价。 */
function loadEprj3Model(target, options = {}) {
  const warnings = []
  const indexFile = target.indexFile || target.targetPath
  let parsed
  try {
    parsed = parseEprj3Project(indexFile)
  } catch (error) {
    throw new Error('eprj3 工程解析失败：' + (error && error.message ? error.message : String(error)))
  }
  pushWarnings(warnings, parsed.warnings)
  const symbols = Array.isArray(parsed.symbols) ? parsed.symbols : []
  const files = parsed.files || { pcb: [], schematics: [] }
  const pcb = parsed.pcb && Array.isArray(parsed.pcb.items) ? parsed.pcb : { items: [], footprints: [], nets: [], pins: [] }
  if (pcb.items.length > MAX_ITEMS) {
    pcb.items = pcb.items.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['图元数量超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }
  const schematic = parsed.schematic && Array.isArray(parsed.schematic.items) ? parsed.schematic : { bbox: null, items: [], sheets: [], symbols: [] }
  if (schematic.items.length > MAX_ITEMS) {
    schematic.items = schematic.items.slice(0, MAX_ITEMS)
    pushWarnings(warnings, ['原理图图元数量超过上限 ' + MAX_ITEMS + '，预览只渲染前 ' + MAX_ITEMS + ' 个。'])
  }
  if (!symbols.length) pushWarnings(warnings, '原理图里没有可识别的器件位号，BOM 与位号检查跳过。')
  if (!parsed.board) pushWarnings(warnings, '工程里没有可解析的 .epcb2，板框与网络检查跳过。')
  const model = {
    schema: SCHEMA,
    generatedAt: Date.now(),
    project: {
      name: target.name || parsed.name,
      title: parsed.title || '',
      dir: target.dir,
      proFile: parsed.indexFile,
      boardFile: files.pcb[0] || '',
      schematicFiles: files.schematics,
      generator: parsed.board ? parsed.board.generator : '',
      formatVersion: parsed.board ? parsed.board.formatVersion : '',
      sourceFormat: 'eprj3',
      warnings: [],
    },
    board: parsed.board,
    pcb,
    schematic,
    bom: buildBom(symbols, {}),
    nets: buildNets(pcb),
  }
  model.project.warnings = warnings.slice(0, MAX_WARNINGS)

  model.checks = aggregateChecks(model, {
    minTraceWidthMm: options.minTraceWidthMm,
    minDrillMm: options.minDrillMm,
    maxBoardMm: options.maxBoardMm,
  })

  try {
    if (model.board && model.board.bbox && model.board.bbox.w > 0 && model.board.bbox.h > 0) {
      const inputs = { ...quoteInputsFromModel(model), qty: options.qty, layers: options.layers }
      for (const key of Object.keys(inputs)) if (inputs[key] === undefined || inputs[key] === null) delete inputs[key]
      model.quote = buildQuote(inputs, { currency: options.currency })
    }
  } catch (error) {
    pushWarnings(model.project.warnings, ['报价估算失败：' + error.message])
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
  const schematicFiles = siblings.schematicFiles.length ? siblings.schematicFiles.map((file) => path.join(target.dir, file)) : target.kind === 'sch' ? [target.targetPath] : []

  let pro = { meta: {}, stackup: [], warnings: [] }
  if (proFile) {
    try { pro = parseKicadPro(readText(proFile, '工程文件')) } catch (error) { pushWarnings(warnings, ['工程文件解析失败：' + error.message]) }
  }
  pushWarnings(warnings, pro.warnings)

  let board = null
  let pcb = { items: [], footprints: [], nets: [], pins: [] }
  if (boardFile) {
    try {
      const parsed = parseKicadPcb(readText(boardFile, 'PCB 文件'))
      board = parsed.board
      pcb = parsed.pcb
      pushWarnings(warnings, parsed.warnings)
    } catch (error) {
      pushWarnings(warnings, ['PCB 解析失败：' + error.message])
    }
  }

  const symbols = []
  let schematic = { bbox: null, items: [], sheets: [], symbols: [] }
  for (let index = 0; index < schematicFiles.length; index++) {
    try {
      const parsed = parseKicadSchematic(readText(schematicFiles[index], '原理图文件'))
      pushWarnings(warnings, parsed.warnings)
      if (index === 0) schematic = parsed.schematic
      for (const symbol of (parsed.schematic && parsed.schematic.symbols) || []) symbols.push(symbol)
    } catch (error) {
      pushWarnings(warnings, ['原理图解析失败（' + path.basename(schematicFiles[index]) + '）：' + error.message])
    }
  }
  if (schematicFiles.length > 1) pushWarnings(warnings, ['工程含 ' + schematicFiles.length + ' 个原理图文件：预览只渲染第一个，BOM 与位号已合并全部图纸。'])

  if (board && Array.isArray(pro.stackup) && pro.stackup.length) {
    const thicknessByName = new Map()
    for (const layer of pro.stackup) if (layer && layer.name) thicknessByName.set(layer.name, layer)
    if (board.stackup) board.stackup = board.stackup.map((layer) => ({ ...layer, ...(thicknessByName.get(layer.name) || {}) }))
    else board.stackup = pro.stackup
  }

  const items = (pcb && Array.isArray(pcb.items)) ? pcb.items : []
  if (items.length > MAX_ITEMS) {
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
  const bom = buildBom(symbols, {})
  const model = {
    schema: SCHEMA,
    generatedAt: Date.now(),
    project: {
      name: target.name,
      title: (pro.meta && (pro.meta.title || pro.meta.projectName)) || schematicTitle,
      dir: target.dir,
      proFile: proFile || '',
      boardFile: boardFile || '',
      schematicFiles,
      generator: board && board.generator ? board.generator : '',
      formatVersion: board && board.formatVersion ? board.formatVersion : '',
      warnings: [],
    },
    board,
    pcb: { ...pcb, nets: (pcb && pcb.nets) || [], pins: (pcb && pcb.pins) || [], footprints: (pcb && pcb.footprints) || [] },
    schematic,
    bom,
    nets: buildNets(pcb),
  }
  pushWarnings(warnings, pro.warnings)
  model.project.warnings = warnings.slice(0, MAX_WARNINGS)

  model.checks = aggregateChecks(model, {
    minTraceWidthMm: options.minTraceWidthMm,
    minDrillMm: options.minDrillMm,
    maxBoardMm: options.maxBoardMm,
  })

  try {
    if (model.board && model.board.bbox && model.board.bbox.w > 0 && model.board.bbox.h > 0) {
      const inputs = { ...quoteInputsFromModel(model), qty: options.qty, layers: options.layers }
      for (const key of Object.keys(inputs)) if (inputs[key] === undefined || inputs[key] === null) delete inputs[key]
      model.quote = buildQuote(inputs, { currency: options.currency })
    }
  } catch (error) {
    pushWarnings(model.project.warnings, ['报价估算失败：' + error.message])
  }
  return model
}