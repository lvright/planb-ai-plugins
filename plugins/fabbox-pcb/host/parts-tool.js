/**
 * 器件库工具：搜索立创商城料号、导入到本地器件库。
 */
import fs from 'node:fs'
import { searchParts, importParts, importPartFiles, listParts, PART_SOURCES, footprintFromPackage } from './parts.js'

function deliverable(file, description) {
  try {
    const stat = fs.statSync(file)
    return { id: 'pcb-part-' + Math.random().toString(36).slice(2, 8), name: file.split('/').pop(), path: file, kind: 'other', size: stat.size, createdAt: Date.now(), description }
  } catch (error) {
    return null
  }
}

export const SEARCH_DEFINITION = {
  name: 'pcb_part_search',
  description: '搜索立创商城/嘉立创元件（按型号或料号，例如 C25744、10k 0402），返回 LCSC 料号、名称、封装、品牌、库存与单价，用于选型和确认封装。搜索本身不写文件，确认后可用 pcb_part_import 导入。',
  parameters: {
    type: 'object',
    properties: {
      keyword: { type: 'string', description: '搜索关键词：LCSC 料号或型号/参数，例如 C25744、10k 0402。' },
      limit: { type: 'number', description: '返回条数（默认 10，最多 50）。' },
    },
    required: ['keyword'],
    additionalProperties: false,
  },
}

export const IMPORT_DEFINITION = {
  name: 'pcb_part_import',
  description: '把立创元件导入本地器件库：可直接给 LCSC 料号在线拉取名称/品牌/封装/价格/库存与 EasyEDA 符号/封装数据；网络不可用时可传本地 EasyEDA JSON 文件（立创EDA 导出的元件/库 JSON 或 EasyEDA 接口响应），文档/文件夹都支持。导入后生成 PCB 时可在 components 里用 lcscId 引用，自动套用封装并输出 BOM 料号表。',
  parameters: {
    type: 'object',
    properties: {
      ids: {
        type: 'array',
        description: '要在线导入的 LCSC 料号列表，例如 ["C25744","C2040"]（一次最多 30 个）。与 files 二选一或同时给。',
        items: { type: 'string' },
      },
      files: {
        type: 'array',
        description: '本地 EasyEDA 元件 JSON 文件或包含 JSON 的文件夹路径（相对工作区或绝对路径）。文件名建议带 Cxxxxx 料号，便于识别。',
        items: { type: 'string' },
      },
    },
    additionalProperties: false,
  },
}

export async function runPartSearch(args, runCtx) {
  const keyword = String((args && args.keyword) || '').trim()
  const result = await searchParts(keyword, args && args.limit)
  const lines = ['## 元件搜索：' + keyword, '', '共 ' + result.total + ' 条，返回 ' + result.items.length + ' 条：', '']
  lines.push('| 料号 | 名称/型号 | 封装 | 品牌 | 库存 | 单价 |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  for (const item of result.items) {
    lines.push('| ' + item.lcsc + ' | ' + (item.name || '-') + ' | ' + (item.package || '-') + ' | ' + (item.manufacturer || '-') + ' | ' + item.stock + ' | ' + (item.price === null ? '-' : '¥' + item.price) + ' |')
  }
  lines.push('', '数据来源：' + PART_SOURCES + '。确认后可用 pcb_part_import 导入本地库。')
  return { ok: true, output: lines.join('\n'), deliverables: [], durationMs: 0 }
}

export async function runPartImport(args, runCtx) {
  const ids = (args && args.ids) || []
  const files = (args && args.files) || []
  if (!ids.length && !files.length) throw new Error('请提供 LCSC 料号（ids）或本地 EasyEDA JSON 文件（files）')
  const imported = []
  const failed = []
  let dir = ''
  if (ids.length) {
    const online = await importParts(ids)
    imported.push(...online.imported.map((item) => ({ ...item, importSource: '在线' })))
    failed.push(...online.failed)
    dir = online.dir
  }
  if (files.length) {
    const local = importPartFiles(files)
    imported.push(...local.imported.map((item) => ({ ...item, importSource: '本地文件' })))
    failed.push(...local.failed)
    dir = local.dir || dir
  }
  const result = { imported, failed, dir }
  const lines = ['## 器件库导入完成', '', '- 成功：' + result.imported.length + ' 个；失败：' + result.failed.length + ' 个', '- 本地库目录：' + result.dir, '']
  if (result.imported.length) {
    lines.push('| 料号 | 名称 | 封装 | 品牌 | 单价 | 来源 | 生成用封装 |')
    lines.push('| --- | --- | --- | --- | --- | --- | --- |')
    for (const item of result.imported) {
      lines.push('| ' + item.lcsc + ' | ' + (item.name || '-') + ' | ' + (item.package || '-') + ' | ' + (item.manufacturer || '-') + ' | ' + (item.price === null ? '-' : '¥' + item.price) + ' | ' + (item.importSource || '在线') + ' | ' + (footprintFromPackage(item.package, item.type) || '按需指定') + ' |')
    }
  }
  if (result.failed.length) {
    lines.push('', '失败项：')
    for (const item of result.failed) lines.push('- ' + (item.lcsc || item.file || '未知') + '：' + item.error)
  }
  lines.push('', '用法：生成 PCB 时在 components 里写 lcscId（如 "lcscId": "C25744"），会自动套用封装并输出 BOM 料号表。')
  const library = listParts()
  const libraryPath = result.dir + '/library.json'
  try { fs.writeFileSync(libraryPath, JSON.stringify(library, null, 2)) } catch (error) { /* 忽略写库快照失败 */ }
  const deliverables = [deliverable(libraryPath, '本地器件库快照（' + library.length + ' 个料号）')].filter(Boolean)
  return { ok: true, output: lines.join('\n'), deliverables, deliverable: deliverables[0], durationMs: 0 }
}
export const EXPORT_DEFINITION = {
  name: 'pcb_part_export',
  description: '把本地器件库里的立创元件导出为 KiCad 库：封装（.kicad_mod，含焊盘/丝印/外框）与符号（.kicad_sym，含矩形/圆与引脚），输出到本地库的 parts-kicad.pretty 与 parts-kicad.kicad_sym，可直接在 KiCad 里添加库使用；不传 ids 时导出整个本地器件库。',
  parameters: {
    type: 'object',
    properties: {
      ids: { type: 'array', description: '要导出的 LCSC 料号；省略则导出本地库全部器件。', items: { type: 'string' } },
    },
    additionalProperties: false,
  },
}

export async function runPartExport(args, runCtx) {
  const { exportFootprints, exportSymbolLibrary } = await import('./kicad-library.js')
  const result = exportFootprints(args && args.ids)
  const symbols = exportSymbolLibrary(args && args.ids)
  const lines = ['## KiCad 元件库导出', '', '- 输出目录：' + result.dir, '- 成功：' + result.exported.length + ' 个；跳过：' + result.skipped.length + ' 个', '']
  if (result.exported.length) {
    lines.push('| 料号 | 封装文件 | 焊盘 | 丝印线 |')
    lines.push('| --- | --- | --- | --- |')
    for (const item of result.exported) lines.push('| ' + item.lcsc + ' | ' + item.name + '.kicad_mod | ' + item.pads + ' | ' + item.silkLines + ' |')
  }
  if (result.skipped.length) {
    lines.push('', '跳过项：')
    for (const item of result.skipped) lines.push('- ' + item.lcsc + '：' + item.reason)
  }
  if (symbols.file) {
    lines.push('', '符号库：' + symbols.file)
    lines.push('', '| 料号 | 符号名 | 引脚数 |', '| --- | --- | --- |')
    for (const item of symbols.symbols) lines.push('| ' + item.lcsc + ' | ' + item.name + ' | ' + item.pins + ' |')
  }
  if (symbols.skipped.length) lines.push('', '未导出符号：' + symbols.skipped.map((item) => item.lcsc + '（' + item.reason + '）').join('；'))
  lines.push('', '用法：KiCad → 符号库管理器 / 封装库管理器 → 添加现有库，分别选择 parts-kicad.kicad_sym 与 parts-kicad.pretty；立创EDA 专业版可通过“导入库文件”使用 .kicad_mod。')
  const readme = result.dir + '/README.md'
  try {
    const rows = ['# parts-kicad · 立创元件库', '', '由 Fabbox 器件库导出（EasyEDA 封装 → .kicad_mod / 符号 → .kicad_sym），导出时间：' + new Date().toISOString(), '', symbols.file ? '符号库：' + symbols.file : '', '', '| 料号 | 封装文件 | 焊盘 |', '| --- | --- | --- |', ...result.exported.map((item) => '| ' + item.lcsc + ' | ' + item.name + '.kicad_mod | ' + item.pads + ' |')]
    fs.writeFileSync(readme, rows.join('\n') + '\n')
  } catch (error) { /* 忽略索引写入失败 */ }
  const deliverables = [deliverable(readme, '元件库索引与说明'), ...(symbols.file ? [deliverable(symbols.file, 'KiCad 符号库（' + symbols.symbols.length + ' 个符号）')].filter(Boolean) : []), ...result.exported.slice(0, 4).map((item) => deliverable(item.file, 'KiCad 封装 ' + item.lcsc))].filter(Boolean)
  return { ok: true, output: lines.join('\n'), deliverables, deliverable: deliverables[0], durationMs: 0 }
}
