/**
 * 包装印刷数据目录：盒型、纸板、开纸规格、印刷方式、表面整饰与地区费率。
 *
 * 数据只读，运行时不写插件目录；所有价格与工艺参数都是规则估算的输入，
 * 不是供应商报价。宿主与预览共用同一份 .pack 数据，避免前后端口径分叉。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')

function readJson(name) {
  const file = path.join(dataDir, name)
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

export const MATERIALS_DATA = readJson('materials.json')
export const STYLES_DATA = readJson('styles.json')
export const SHEETS_DATA = readJson('sheets.json')
export const PROCESSES_DATA = readJson('processes.json')
export const RATES_DATA = readJson('rates.json')
export const STRUCTURES_DATA = readJson('structures.json')

export const BOARDS = MATERIALS_DATA.boards
export const STYLES = STYLES_DATA.styles
export const SHEET_PARENTS = SHEETS_DATA.parents
export const PRINT_METHODS = PROCESSES_DATA.printMethods
export const FINISHINGS = PROCESSES_DATA.finishings
export const PROCESS_TEMPLATES = PROCESSES_DATA.processTemplates
export const QC_CHECKS = PROCESSES_DATA.qcChecks
export const ARTWORK_GUIDELINES = PROCESSES_DATA.artworkGuidelines
export const REGIONS = RATES_DATA.regions
export const RATE_DEFAULTS = RATES_DATA.defaults
export const COST_RULES = RATES_DATA.cost
export const STRUCTURES = STRUCTURES_DATA.structures

export const FAMILY_NAMES = {
  'folding-carton': '折叠纸盒',
  corrugated: '瓦楞箱',
  flexible: '软包装',
  label: '标签',
  commercial: '商业印品',
}

export function familyName(family) {
  return FAMILY_NAMES[family] || String(family || '')
}

export function getBoard(id) {
  return BOARDS.find((item) => item.id === id) || null
}

export function getStyle(id) {
  return STYLES.find((item) => item.id === id) || null
}

export function getStructure(id) {
  return STRUCTURES.find((item) => item.id === id) || null
}

export function listStructures() {
  return STRUCTURES.map((item) => ({ ...item }))
}

export function getSheetParent(id) {
  return SHEET_PARENTS.find((item) => item.id === id) || null
}

export function getPrintMethod(id) {
  return PRINT_METHODS[id] || null
}

export function getFinishing(id) {
  return FINISHINGS.find((item) => item.id === id) || null
}

export function getRegion(id) {
  return REGIONS[id] || REGIONS.other || null
}

export function getProcessTemplate(family) {
  return PROCESS_TEMPLATES[family] || []
}

export function listStyles() {
  return STYLES.map((item) => ({ ...item }))
}

export function listBoards(family) {
  return BOARDS.filter((item) => !family || item.family === family).map((item) => ({ ...item }))
}

export function listFinishings(family) {
  return FINISHINGS.filter((item) => item.families.includes(family)).map((item) => ({ ...item }))
}

export function listPrintMethods(family) {
  return Object.values(PRINT_METHODS).filter((item) => item.family === family || item.families?.includes(family))
}

export function listSheetParents(family, printMethodId) {
  return SHEET_PARENTS.filter((parent) => {
    if (parent.family !== family && !parent.families?.includes(family)) return false
    if (!printMethodId) return true
    return parent.printMethods.includes(printMethodId)
  })
}

export function listRegions() {
  return Object.values(REGIONS)
}

/** 纸板按面积计价：优先使用数据里的每平方米价，否则由克重与吨价折算。 */
export function boardPricePerM2(board) {
  if (!board) return 0
  const direct = Number(board.priceCnyPerM2)
  if (Number.isFinite(direct) && direct > 0) return direct
  const gsm = Number(board.gsm) || 0
  const kgPrice = Number(board.priceCnyPerKg) || 0
  return (gsm / 1000) * kgPrice
}

export function boardWeightKgPerM2(board) {
  if (!board) return 0
  const gsm = Number(board.gsm) || 0
  return gsm / 1000
}

export function boardThicknessMm(board) {
  return Number(board && board.caliperMm) || 0.4
}

export function styleDefaults(style) {
  const dims = (style && style.defaults) || {}
  return {
    lengthMm: Number(dims.lengthMm ?? 90),
    widthMm: Number(dims.widthMm ?? 55),
    depthMm: Number(dims.depthMm ?? 130),
  }
}

/** 按盒型家族选择默认材料；未知家族返回 null。 */
export function defaultBoardForStyle(style) {
  if (!style) return null
  return BOARDS.find((item) => item.family === style.family) || null
}

/** 校验盒型与材料是否属于同一家族，返回可用材料列表。 */
export function boardsForStyle(style) {
  if (!style) return []
  return BOARDS.filter((item) => item.family === style.family)
}

export function finishingsForStyle(style) {
  if (!style) return []
  return FINISHINGS.filter((item) => item.families.includes(style.family))
}

export function methodsForStyle(style) {
  if (!style) return []
  return listPrintMethods(style.family)
}

export function parentsForStyle(style, methodId) {
  if (!style) return []
  return listSheetParents(style.family, methodId)
}
