'use strict'

/**
 * Fabbox Office 插件宿主入口。
 *
 * 直接写 OOXML（ZIP + XML），不调用 Office、LibreOffice 或任何第三方库；
 * 生成后先做包结构自检再落盘，避免把“打不开/要修复”的文件交给用户。
 *
 * 工具路径一律相对会话工作区；写入拒绝越出工作区，只读权限下拒绝生成。
 */

const fs = require('node:fs')
const path = require('node:path')
const { buildDocx, readDocx } = require('./docx')
const { buildXlsx, readXlsx } = require('./xlsx')
const { buildPptx, readPptx, THEMES } = require('./pptx')
const { readZip } = require('./zip')
const { validatePackage } = require('./validate')

const PLUGIN_ID = 'fabbox-office'
const TOOL_DOCX = 'office_docx_create'
const TOOL_XLSX = 'office_xlsx_create'
const TOOL_PPTX = 'office_pptx_create'
const TOOL_READ = 'office_read'
const TOOL_VALIDATE = 'office_validate'
const MAX_READ_CHARS = 60000
const EXTENSIONS = { docx: '.docx', xlsx: '.xlsx', pptx: '.pptx' }

function loggerOf(ctx) {
  return ctx && ctx.logger && typeof ctx.logger.info === 'function'
    ? ctx.logger
    : { info: () => undefined, warn: () => undefined, error: () => undefined }
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function errorMessage(error) {
  return error && error.message ? String(error.message) : String(error)
}

function workspaceOf(runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!workspace) throw new Error('缺少会话工作区，无法定位文件')
  return path.resolve(workspace)
}

/** 接受工作区相对路径，绝对路径也必须落在工作区内。 */
function resolveInWorkspace(input, workspace) {
  const raw = String(input || '').trim()
  if (!raw) throw new Error('缺少文件路径')
  if (raw.includes('\0')) throw new Error('文件路径包含非法字符')
  const target = path.resolve(workspace, raw)
  const relative = path.relative(workspace, target)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('路径必须位于当前会话工作区内：' + raw)
  }
  if (!realPathInside(workspace, target)) {
    throw new Error('路径经符号链接解析后落在工作区之外：' + raw)
  }
  return target
}

/** 词法检查不够：目标或其父目录可能是指向工作区外的符号链接。 */
function realPathInside(workspace, target) {
  let realWorkspace
  try {
    realWorkspace = fs.realpathSync(workspace)
  } catch {
    return false
  }
  let probe = target
  const rest = []
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe)
    if (parent === probe) return false
    rest.unshift(path.basename(probe))
    probe = parent
  }
  let realProbe
  try {
    realProbe = fs.realpathSync(probe)
  } catch {
    return false
  }
  const resolved = rest.length ? path.resolve(realProbe, ...rest) : realProbe
  return resolved === realWorkspace || resolved.startsWith(realWorkspace + path.sep)
}

function resolveOutput(input, workspace, format) {
  let target = resolveInWorkspace(input, workspace)
  const extension = path.extname(target).toLowerCase()
  if (!extension) target += EXTENSIONS[format]
  else if (extension !== EXTENSIONS[format]) {
    throw new Error('输出扩展名必须是 ' + EXTENSIONS[format] + '，当前为 ' + extension)
  }
  return target
}

function writeDocument(buffer, target, overwrite) {
  if (fs.existsSync(target) && overwrite !== true) {
    throw new Error('文件已存在：' + path.basename(target) + '。需要覆盖时传 overwrite: true')
  }
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, buffer)
}

function requireWritable(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') throw new Error('当前为只读权限模式，不能生成文件')
}

function deliverableFor(file, kind, description) {
  const stat = fs.statSync(file)
  return {
    id: 'office-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
    name: path.basename(file),
    path: file,
    kind,
    size: stat.size,
    createdAt: Date.now(),
    description,
  }
}

function blockCounts(blocks) {
  const counts = { heading: 0, paragraph: 0, list: 0, table: 0 }
  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'heading') counts.heading += 1
    else if (block.type === 'table') counts.table += 1
    else if (block.type === 'bullets' || block.type === 'numbers') counts.list += 1
    else if (block.type === 'paragraph' || block.type === 'text') counts.paragraph += 1
  }
  return counts
}

function outputPathLabel(target, workspace) {
  return path.relative(workspace, target).split(path.sep).join('/')
}

function selfCheck(buffer, label) {
  const check = validatePackage(buffer)
  if (!check.ok) {
    throw new Error(label + '结构自检未通过：' + check.errors.join('；'))
  }
  return check
}

async function runDocxCreate(args, runCtx, config) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const target = resolveOutput(args.path, workspace, 'docx')
    const blocks = Array.isArray(args.blocks) ? args.blocks : []
    if (!blocks.length && !args.title) throw new Error('至少需要 title 或一个 blocks 条目')
    const buffer = buildDocx(
      {
        title: args.title,
        subtitle: args.subtitle,
        author: args.author,
        page: args.page,
        blocks,
      },
      { font: config.font, author: config.author },
    )
    const check = selfCheck(buffer, 'Word 文档')
    writeDocument(buffer, target, args.overwrite)
    const counts = blockCounts(blocks)
    const lines = [
      '已生成 Word 文档：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 结构：标题 ' + (args.title ? 1 : 0) + '、正文段 ' + counts.paragraph + '、标题段 ' + counts.heading + '、列表 ' + counts.list + '、表格 ' + counts.table,
      '· 自检：通过（' + check.stats.parts + ' 个部件，XML ' + check.stats.xmlParts + ' 个）',
    ]
    if (!args.title) lines.push('提示：没有设置 title，文档从第一个 block 开始。')
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'docx', 'Word 文档')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

async function runXlsxCreate(args, runCtx, config) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const target = resolveOutput(args.path, workspace, 'xlsx')
    const sheets = Array.isArray(args.sheets) ? args.sheets : []
    if (!sheets.length) throw new Error('至少需要一个 sheet')
    const buffer = buildXlsx({ sheets, title: args.title, author: args.author }, { author: config.author, font: config.font })
    const check = selfCheck(buffer, 'Excel 工作簿')
    writeDocument(buffer, target, args.overwrite)
    const rowCount = sheets.reduce((sum, sheet) => sum + (Array.isArray(sheet.rows) ? sheet.rows.length : 0), 0)
    const lines = [
      '已生成 Excel 工作簿：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 结构：工作表 ' + sheets.length + '、数据行 ' + rowCount,
      '· 自检：通过（' + check.stats.parts + ' 个部件，XML ' + check.stats.xmlParts + ' 个）',
    ]
    const formulaCount = sheets.reduce((sum, sheet) => sum + (Array.isArray(sheet.rows) ? sheet.rows.reduce((rowSum, row) => rowSum + (Array.isArray(row) ? row.filter((cell) => typeof cell === 'string' && cell.startsWith('=')).length : 0), 0) : 0), 0)
    if (formulaCount) lines.push('· 公式：' + formulaCount + ' 个（设置 fullCalcOnLoad，打开时自动重算）')
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'xlsx', 'Excel 工作簿')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

function countSlideItems(slide) {
  const keys = ['bullets', 'items', 'cards', 'steps']
  let total = 0
  for (const key of keys) {
    if (Array.isArray(slide && slide[key])) total += slide[key].length
  }
  if (Array.isArray(slide && slide.rows)) total += slide.rows.length
  return total
}

async function runPptxCreate(args, runCtx, config) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const target = resolveOutput(args.path, workspace, 'pptx')
    const slides = Array.isArray(args.slides) ? args.slides : []
    if (!slides.length) throw new Error('至少需要一页 slide')
    const themeName = typeof args.theme === 'string' && args.theme ? args.theme : 'consulting'
    const buffer = await buildPptx(
      {
        title: args.title,
        subtitle: args.subtitle,
        author: args.author,
        date: args.date,
        theme: themeName,
        autoCover: args.autoCover,
        slides,
      },
      { author: config.author, theme: themeName },
    )
    const check = selfCheck(buffer, 'PowerPoint 演示文稿')
    writeDocument(buffer, target, args.overwrite)
    const autoCover = args.autoCover !== false && args.title && slides[0]
      && slides[0].type !== 'cover' && slides[0].type !== 'section' ? 1 : 0
    const slideCount = slides.length + autoCover
    const itemCount = slides.reduce((sum, slide) => sum + countSlideItems(slide), 0)
    const noteCount = slides.filter((slide) => slide && slide.notes).length
    const themeLabel = THEMES[themeName] && THEMES[themeName].label ? THEMES[themeName].label : themeName
    const lines = [
      '已生成 PowerPoint 演示文稿：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 结构：幻灯片 ' + slideCount + ' 页（' + themeLabel + '主题）、内容块 ' + itemCount + (noteCount ? '、备注 ' + noteCount + ' 页' : ''),
      '· 自检：通过（' + check.stats.parts + ' 个部件，XML ' + check.stats.xmlParts + ' 个）',
      '· 版式：封面 / 目录 / 章节页 / 要点 / 卡片 / KPI / 表格 / 流程 / 结尾；图片与图表不在本版能力内',
    ]
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'pptx', 'PowerPoint 演示文稿')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

function detectFormat(target) {
  const extension = path.extname(target).toLowerCase().replace(/^\./, '')
  if (extension === 'docx' || extension === 'xlsx' || extension === 'pptx') return extension
  const check = validatePackage(fs.readFileSync(target))
  return check.format || null
}

async function runRead(args, runCtx) {
  const started = Date.now()
  try {
    const workspace = workspaceOf(runCtx)
    const target = resolveInWorkspace(args.path, workspace)
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) throw new Error('文件不存在：' + args.path)
    const buffer = fs.readFileSync(target)
    const format = detectFormat(target)
    if (!format) throw new Error('只支持 .docx / .xlsx / .pptx')
    const files = readZip(buffer)
    const result = format === 'docx' ? readDocx(files) : format === 'xlsx' ? readXlsx(files) : readPptx(files)
    const limit = Number.isFinite(Number(args.maxChars)) ? Math.max(2000, Math.min(MAX_READ_CHARS, Number(args.maxChars))) : 40000
    let markdown = String(result.markdown || '')
    if (markdown.length > limit) markdown = markdown.slice(0, limit) + '\n\n…（已截断，共 ' + String(result.markdown || '').length + ' 字符）'
    const summary = result.summary || {}
    const summaryLine = format === 'docx'
      ? '段落 ' + (summary.paragraphs || 0) + '、表格 ' + (summary.tables || 0)
      : format === 'xlsx'
        ? '工作表 ' + (summary.sheets || 0) + '、行 ' + (summary.rows || 0) + (summary.truncated ? '（已截断）' : '')
        : '幻灯片 ' + (summary.slides || 0) + '、要点 ' + (summary.bullets || 0)
    return {
      ok: true,
      output: '读取 ' + outputPathLabel(target, workspace) + '（' + format + '，' + summaryLine + '）：\n\n' + markdown,
      durationMs: Date.now() - started,
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

async function runValidate(args, runCtx) {
  const started = Date.now()
  try {
    const workspace = workspaceOf(runCtx)
    const target = resolveInWorkspace(args.path, workspace)
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) throw new Error('文件不存在：' + args.path)
    const buffer = fs.readFileSync(target)
    const result = validatePackage(buffer)
    const header = '结构校验' + (result.ok ? '通过' : '未通过') + '：' + outputPathLabel(target, workspace)
      + '（' + (result.format || '未知格式') + '，' + formatBytes(buffer.length) + '）'
    const lines = [header]
    lines.push('· 部件 ' + result.stats.parts + ' 个，XML/关系 ' + result.stats.xmlParts + ' 个，内容类型覆盖 ' + result.stats.overrides + ' 个')
    if (result.errors.length) lines.push('', '错误：', ...result.errors.map((item) => '- ' + item))
    if (result.warnings.length) lines.push('', '警告：', ...result.warnings.map((item) => '- ' + item))
    if (result.ok && !result.warnings.length) lines.push('· 未发现结构问题（不代表版式与渲染效果）')
    return {
      ok: result.ok,
      output: lines.join('\n'),
      error: result.ok ? undefined : '包结构存在 ' + result.errors.length + ' 个问题',
      durationMs: Date.now() - started,
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

function toolDefinitions(settings) {
  const docxParameters = {
    type: 'object',
    properties: {
      path: { type: 'string', description: '输出路径，相对工作区，必须以 .docx 结尾' },
      title: { type: 'string', description: '文档标题（居中大标题）' },
      subtitle: { type: 'string', description: '副标题（可选）' },
      author: { type: 'string', description: '作者，写入文档属性' },
      page: {
        type: 'object',
        properties: {
          size: { type: 'string', enum: ['A4', 'A3', 'Letter'] },
          orientation: { type: 'string', enum: ['portrait', 'landscape'] },
          margins: { description: 'normal / narrow / moderate，或 {top,right,bottom,left}（厘米）' },
        },
        additionalProperties: true,
      },
      blocks: {
        type: 'array',
        description: '文档内容块：heading、paragraph、bullets、numbers、table、pageBreak、spacer',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['heading', 'paragraph', 'bullets', 'numbers', 'table', 'pageBreak', 'spacer'] },
            text: { type: 'string' },
            level: { type: 'number', description: 'heading 为 1-3；列表项为 0-2' },
            align: { type: 'string', enum: ['left', 'center', 'right', 'justify'] },
            bold: { type: 'boolean' },
            italic: { type: 'boolean' },
            color: { type: 'string', description: '十六进制颜色，如 1F3864' },
            size: { type: 'number', description: '字号（磅）' },
            items: { type: 'array', items: { type: 'object' }, description: 'bullets/numbers 的条目，字符串或 {text, level}' },
            headers: { type: 'array', items: { type: 'object' }, description: '表格表头' },
            rows: { type: 'array', items: { type: 'array' }, description: '表格数据行' },
            widths: { type: 'array', items: { type: 'number' }, description: '列宽比例' },
            caption: { type: 'string', description: '表格标题' },
            numericColumns: { type: 'array', items: { type: 'number' }, description: '按列索引右对齐的数字列' },
          },
          additionalProperties: true,
        },
      },
      overwrite: { type: 'boolean', description: '目标已存在时是否覆盖，默认 false' },
    },
    required: ['path', 'blocks'],
    additionalProperties: false,
  }
  return {
    [TOOL_DOCX]: {
      description: '生成 Word（.docx）：标题、副标题、段落、项目符号、编号、表格、分页。'
        + '内置 OOXML 写出，不需要安装 Office 或 LibreOffice；文件路径相对会话工作区。生成前会做包结构自检。',
      parameters: docxParameters,
    },
    [TOOL_XLSX]: {
      description: '生成 Excel（.xlsx）：多工作表、表头、列宽、数字格式、合并单元格、冻结表头、公式（= 开头）。'
        + '零依赖写出；公式在打开时由 Excel/WPS 重算。文件路径相对会话工作区。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输出路径，相对工作区，必须以 .xlsx 结尾' },
          title: { type: 'string', description: '工作簿标题，写入文档属性' },
          author: { type: 'string', description: '作者' },
          sheets: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: '工作表名（≤31 字符）' },
                title: { type: 'string', description: '表内大标题行（自动合并）' },
                headers: { type: 'array', items: { type: 'object' }, description: '表头行' },
                rows: { type: 'array', items: { type: 'array' }, description: '数据行；= 开头写为公式' },
                widths: { type: 'array', items: { type: 'number' }, description: '列宽（字符数），默认 12' },
                formats: { type: 'array', items: { type: 'string' }, description: '每列数字格式，如 #,##0.00、0.0%' },
                freezeHeader: { type: 'boolean', description: '冻结表头，默认 true' },
                autoFilter: { type: 'boolean', description: '表头自动筛选，默认 true' },
                merges: { type: 'array', items: { type: 'string' }, description: '额外合并区域，如 B2:C2' },
              },
              required: ['name', 'rows'],
              additionalProperties: false,
            },
          },
          overwrite: { type: 'boolean', description: '目标已存在时是否覆盖，默认 false' },
        },
        required: ['path', 'sheets'],
        additionalProperties: false,
      },
    },
    [TOOL_PPTX]: {
      description: '生成 PowerPoint（.pptx，16:9）：封面、目录、章节、要点、卡片、KPI、表格、流程与结尾页。'
        + '内置三套主题与固定版式，产出原生可编辑的 PPTX，不需要 Office 或 LibreOffice。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输出路径，相对工作区，必须以 .pptx 结尾' },
          title: { type: 'string', description: '演示文稿标题（写入页脚与封面）' },
          subtitle: { type: 'string', description: '副标题（封面缺省时使用）' },
          author: { type: 'string', description: '作者，写入文档属性' },
          date: { type: 'string', description: '日期，写入封面与文档属性' },
          theme: { type: 'string', enum: ['consulting', 'midnight', 'academic'], description: '主题：consulting 商务白、midnight 深色路演、academic 学术青' },
          autoCover: { type: 'boolean', description: '首页不是封面时自动补一页封面，默认 true' },
          slides: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['cover', 'agenda', 'section', 'bullets', 'cards', 'kpi', 'table', 'process', 'closing'], description: '版式类型' },
                title: { type: 'string' },
                subtitle: { type: 'string' },
                kicker: { type: 'string', description: '标题上方的短标签，如 “01 · 零件构成”' },
                number: { type: 'string', description: 'section 页的章节号，缺省按页序' },
                bullets: { type: 'array', maxItems: 6, items: {}, description: '要点：字符串或 {title, note}，最多 6 条' },
                items: { type: 'array', maxItems: 6, items: {}, description: '目录/KPI 条目：字符串或 {title, note, value}' },
                cards: { type: 'array', maxItems: 4, items: {}, description: '卡片：{title, note}，最多 4 张' },
                steps: { type: 'array', maxItems: 5, items: {}, description: '流程步骤：{title, note}，最多 5 步' },
                headers: { type: 'array', items: {}, description: '表格表头' },
                rows: { type: 'array', items: { type: 'array' }, description: '表格数据行' },
                widths: { type: 'array', items: { type: 'number' }, description: '表格列宽比例' },
                note: { type: 'string', description: '表格下方注释' },
                takeaway: { type: 'string', description: '要点页底部的结论条' },
                meta: { type: 'array', items: {}, description: '封面底部信息行' },
                contact: { type: 'string', description: '结尾页联系方式' },
                notes: { type: 'string', description: '演讲者备注' },
                layout: { type: 'string', description: '旧参数兼容：cover / content' },
              },
              additionalProperties: false,
            },
          },
          overwrite: { type: 'boolean', description: '目标已存在时是否覆盖，默认 false' },
        },
        required: ['path', 'slides'],
        additionalProperties: false,
      },
    },
    [TOOL_READ]: {
      description: '读取 Word / Excel / PowerPoint 并输出结构化文本（Markdown）。用于生成后自检、读取用户上传的 OOXML 文件；不修改文件。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '文件路径，相对工作区（.docx / .xlsx / .pptx）' },
          maxChars: { type: 'number', description: '输出上限字符数，默认 40000' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    [TOOL_VALIDATE]: {
      description: '校验 OOXML 包结构：ZIP 完整性、XML 是否成形、内容类型是否覆盖、关系目标是否存在。'
        + '用于交付前确认文件不会触发“需要修复”。只做结构校验，不判断版式效果。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '文件路径，相对工作区（.docx / .xlsx / .pptx）' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
  }
}

function apply(ctx, config) {
  const logger = loggerOf(ctx)
  const settings = {
    font: config && typeof config.font === 'string' && config.font.trim() ? config.font.trim() : 'Microsoft YaHei',
    author: config && typeof config.author === 'string' && config.author.trim() ? config.author.trim() : 'Fabbox',
  }
  if (!ctx || !ctx.tools || typeof ctx.tools.register !== 'function') {
    logger.warn('office 插件已激活，但宿主没有提供 tools 服务')
    return () => undefined
  }
  const disposers = []
  const definitions = toolDefinitions(settings)
  const handlers = {
    [TOOL_DOCX]: (args, runCtx) => runDocxCreate(args, runCtx, settings),
    [TOOL_XLSX]: (args, runCtx) => runXlsxCreate(args, runCtx, settings),
    [TOOL_PPTX]: (args, runCtx) => runPptxCreate(args, runCtx, settings),
    [TOOL_READ]: (args, runCtx) => runRead(args, runCtx),
    [TOOL_VALIDATE]: (args, runCtx) => runValidate(args, runCtx),
  }
  for (const [name, definition] of Object.entries(definitions)) {
    try {
      const dispose = ctx.tools.register({ definition: { name, ...definition }, run: handlers[name] })
      if (typeof dispose === 'function') disposers.push(dispose)
    } catch (error) {
      logger.warn('office 工具注册失败：' + name, { error: errorMessage(error) })
    }
  }
  logger.info('office 插件已激活', { tools: Object.keys(definitions).length, font: settings.font })
  return () => {
    for (const dispose of disposers) {
      try { dispose() } catch { /* 插件卸载不应影响其他工具 */ }
    }
  }
}

module.exports = {
  apply,
  PLUGIN_ID,
  TOOL_DOCX,
  TOOL_XLSX,
  TOOL_PPTX,
  TOOL_READ,
  TOOL_VALIDATE,
  resolveInWorkspace,
  resolveOutput,
}
module.exports.default = { apply }
