'use strict'

// 工具读写和演示文稿的插图都受会话工作区约束。

const fs = require('node:fs')
const path = require('node:path')
const { buildDocx, readDocx } = require('./docx')
const { buildXlsx, readXlsx } = require('./xlsx')
const { buildPptx, readPptx } = require('./pptx')
const { editPptx } = require('./pptx-edit')
const { buildPdf } = require('./pdf')
const { readZip } = require('./zip')
const { validatePackage } = require('./validate')

const PLUGIN_ID = 'planb-office'
const TOOL_DOCX = 'office_docx_create'
const TOOL_XLSX = 'office_xlsx_create'
const TOOL_PPTX = 'office_pptx_create'
const TOOL_PPTX_EDIT = 'office_pptx_edit'
const TOOL_PDF = 'office_pdf_create'
const TOOL_READ = 'office_read'
const TOOL_VALIDATE = 'office_validate'
const MAX_READ_CHARS = 60000
const EXTENSIONS = { docx: '.docx', xlsx: '.xlsx', pptx: '.pptx', pdf: '.pdf' }
const NAME_EXAMPLES = { docx: '工艺说明.docx', xlsx: '物料清单.xlsx', pptx: '评审报告.pptx', pdf: '检验报告.pdf' }
const FORMAT_LABELS = { docx: 'Word 文档', xlsx: 'Excel 工作簿', pptx: 'PowerPoint 演示文稿', pdf: 'PDF 文档' }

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
  while (!fs.lstatSync(probe, { throwIfNoEntry: false })) {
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
  if (!extension) target = resolveInWorkspace(target + EXTENSIONS[format], workspace)
  else if (extension !== EXTENSIONS[format]) {
    throw new Error('输出扩展名必须是 ' + EXTENSIONS[format] + '，当前为 ' + extension)
  }
  const mainName = path.basename(target, EXTENSIONS[format])
  if (!/[\u3400-\u9fff]/.test(mainName)) {
    throw new Error('输出文件名必须使用中文：主文件名「' + mainName + '」不含中文，请改用中文文件名（保留扩展名 '
      + EXTENSIONS[format] + '），例如「' + NAME_EXAMPLES[format] + '」。')
  }
  return target
}

function writeDocument(buffer, target, overwrite) {
  if (fs.existsSync(target) && overwrite !== true) {
    throw new Error('文件已存在：' + path.basename(target) + '。如需覆盖，请确认覆盖后重试')
  }
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, buffer, { flag: overwrite === true ? 'w' : 'wx' })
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
    else if (block.type === 'paragraph' || block.type === 'text' || block.type === 'callout') counts.paragraph += 1
  }
  return counts
}

function outputPathLabel(target, workspace) {
  return path.relative(workspace, target).split(path.sep).join('/')
}

function selfCheck(buffer, label) {
  const check = validatePackage(buffer)
  if (!check.ok) {
    throw new Error(label + '未通过完整性检查，请检查内容后重试；若仍失败，请减少长段落或表格后重试')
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
    if (!blocks.length && !args.title) throw new Error('至少需要文档标题或一项正文内容')
    const buffer = buildDocx(
      {
        title: args.title,
        subtitle: args.subtitle,
        author: args.author,
        page: args.page,
        blocks,
        header: args.header,
        footer: args.footer,
        pageNumbers: args.pageNumbers,
      },
      { font: config.font, author: config.author },
    )
    const check = selfCheck(buffer, 'Word 文档')
    writeDocument(buffer, target, args.overwrite)
    const counts = blockCounts(blocks)
    const lines = [
      '已生成 Word 文档：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 内容：正文段 ' + counts.paragraph + ' 段、小标题 ' + counts.heading + ' 个、列表 ' + counts.list + ' 组、表格 ' + counts.table + ' 个',
      '· 检查：通过，文档结构完整',
    ]
    if (!args.title) lines.push('提示：没有设置文档标题，正文从第一项内容开始。')
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'docx', (args.title ? args.title + ' · ' : '') + 'Word 文档')],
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
    if (!sheets.length) throw new Error('至少需要一张工作表')
    const buffer = buildXlsx({ sheets, title: args.title, author: args.author }, { author: config.author, font: config.font })
    const check = selfCheck(buffer, 'Excel 工作簿')
    writeDocument(buffer, target, args.overwrite)
    const rowCount = sheets.reduce((sum, sheet) => sum + (Array.isArray(sheet.rows) ? sheet.rows.length : 0), 0)
    const lines = [
      '已生成 Excel 工作簿：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 内容：工作表 ' + sheets.length + ' 张、数据行 ' + rowCount + ' 行',
      '· 检查：通过，工作簿结构完整',
    ]
    let formulaCount = 0
    for (const sheet of sheets) {
      for (const row of sheet.rows || []) {
        if (!Array.isArray(row)) continue
        for (const cell of row) {
          if ((typeof cell === 'string' && cell.startsWith('=') && cell.length > 1) || cell?.formula) formulaCount++
        }
      }
    }
    if (formulaCount) lines.push('· 公式：' + formulaCount + ' 个（打开文件时自动重算）')
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'xlsx', (args.title ? args.title + ' · ' : '') + 'Excel 工作簿')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

function readImage(input, workspace) {
  const file = resolveInWorkspace(input, workspace)
  const info = fs.statSync(file)
  if (!info.isFile() || info.size > 20 * 1024 * 1024) throw new Error('图片须为不超过 20 MB 的 PNG 或 JPEG 文件')
  const bytes = fs.readFileSync(file)
  const png = bytes.length >= 33 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    && bytes.toString('ascii', 12, 16) === 'IHDR' && bytes.readUInt32BE(16) && bytes.readUInt32BE(20)
  const jpeg = bytes.length >= 12 && bytes.readUInt16BE(0) === 0xffd8 && bytes[2] === 0xff
  if (!png && !jpeg) throw new Error('无法识别图片，请使用 PNG 或 JPEG 文件：' + input)
  return bytes
}

async function runPptxCreate(args, runCtx, config) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const target = resolveOutput(args.path, workspace, 'pptx')
    const slides = Array.isArray(args.slides) ? args.slides : []
    if (!slides.length) throw new Error('至少需要一页幻灯片')
    const themeName = typeof args.theme === 'string' && args.theme ? args.theme : 'consulting'
    let plan
    const buffer = await buildPptx(
      {
        title: args.title,
        subtitle: args.subtitle,
        author: args.author,
        date: args.date,
        theme: themeName,
        ratio: args.ratio,
        pageNumbers: args.pageNumbers,
        background: args.background,
        color: args.color,
        accent: args.accent,
        autoCover: args.autoCover,
        slides,
      },
      {
        author: config.author,
        font: config.font,
        readImage: (file) => readImage(file, workspace),
        onPlan: (result) => { plan = result },
      },
    )
    const check = selfCheck(buffer, 'PowerPoint 演示文稿')
    writeDocument(buffer, target, args.overwrite)
    const lines = [
      '已生成 PowerPoint 演示文稿：' + outputPathLabel(target, workspace),
      '· 大小：' + formatBytes(buffer.length),
      '· 内容：幻灯片 ' + plan.slides + ' 页' + (plan.notes ? '、备注 ' + plan.notes + ' 页' : ''),
      '· 检查：通过，演示文稿结构完整' + (plan.warnings?.length ? '；有 ' + plan.warnings.length + ' 个排版提醒' : ''),
    ]
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'pptx', (args.title ? args.title + ' · ' : '') + 'PowerPoint 演示文稿')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

async function runPptxEdit(args, runCtx) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const source = resolveInWorkspace(args.source, workspace)
    const target = resolveOutput(args.path, workspace, 'pptx')
    if (!fs.existsSync(source) || !fs.statSync(source).isFile()) throw new Error('源演示文稿不存在')
    if (source === target) throw new Error('编辑 PPT 必须另存为新文件，原稿不会被覆盖')
    if (fs.existsSync(target) && fs.realpathSync(source) === fs.realpathSync(target)) {
      throw new Error('编辑 PPT 必须另存为新文件，原稿不会被覆盖')
    }
    if (!Array.isArray(args.edits) || !args.edits.length) throw new Error('至少需要一项 PPT 修改')
    const result = editPptx(fs.readFileSync(source), args.edits)
    const check = selfCheck(result.buffer, '修改后的 PowerPoint 演示文稿')
    writeDocument(result.buffer, target, args.overwrite)
    return {
      ok: true,
      output: ['已另存 PowerPoint：' + outputPathLabel(target, workspace), '· 修改：' + result.slides + ' 页、' + result.objects + ' 个对象、替换文字 ' + result.replacements + ' 处', '· 检查：通过，原稿保持不变'].join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'pptx', '修改后的 PowerPoint 演示文稿')],
    }
  } catch (error) {
    return { ok: false, output: '', error: errorMessage(error), durationMs: Date.now() - started }
  }
}

async function runPdfCreate(args, runCtx, config) {
  const started = Date.now()
  try {
    requireWritable(runCtx)
    const workspace = workspaceOf(runCtx)
    const target = resolveOutput(args.path, workspace, 'pdf')
    const blocks = Array.isArray(args.blocks) ? args.blocks : []
    if (!blocks.length && !args.title) throw new Error('至少需要文档标题或一项正文内容')
    const buffer = buildPdf({
      title: args.title,
      subtitle: args.subtitle,
      author: args.author,
      page: args.page,
      header: args.header,
      footer: args.footer,
      pageNumbers: args.pageNumbers,
      blocks,
    }, { author: config.author })
    writeDocument(buffer, target, args.overwrite)
    return {
      ok: true,
      output: ['已生成 PDF 文档：' + outputPathLabel(target, workspace), '· 大小：' + formatBytes(buffer.length), '· 内容：共 ' + blocks.length + ' 个内容块', '· 文字：可搜索、可复制'].join('\n'),
      durationMs: Date.now() - started,
      deliverables: [deliverableFor(target, 'pdf', (args.title ? args.title + ' · ' : '') + 'PDF 文档')],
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
    if (!format) throw new Error('仅支持 Word、Excel 和 PowerPoint 文档')
    const files = readZip(buffer)
    const result = format === 'docx'
      ? readDocx(files)
      : format === 'xlsx'
        ? readXlsx(files)
        : readPptx(files, { inspect: args.inspect === true, slide: args.slide })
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
      output: '已读取 ' + (FORMAT_LABELS[format] || '文档') + '：' + outputPathLabel(target, workspace) + '（' + summaryLine + '）：\n\n' + markdown,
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
    const formatLabel = FORMAT_LABELS[result.format] || '文档'
    const header = '文件结构校验' + (result.ok ? '通过' : '未通过') + '：' + outputPathLabel(target, workspace)
      + '（' + formatLabel + '，' + formatBytes(buffer.length) + '）'
    const lines = [header]
    lines.push('· 已检查内部组成与关联关系，共 ' + result.stats.parts + ' 个组成部分')
    if (result.errors.length) lines.push('', '错误：', ...result.errors.map((item) => '- ' + item))
    if (result.warnings.length) lines.push('', '警告：', ...result.warnings.map((item) => '- ' + item))
    if (result.ok && !result.warnings.length) lines.push('· 未发现结构问题（不代表版式与渲染效果）')
    return {
      ok: result.ok,
      output: lines.join('\n'),
      error: result.ok ? undefined : '文件结构存在 ' + result.errors.length + ' 个问题，请按下方说明处理后重试',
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
      path: { type: 'string', description: '输出路径（相对工作区），主文件名必须使用中文并使用 .docx 扩展名，例如 工艺说明.docx' },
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
        description: '正文、分级标题、列表、表格、提示框、分页与留白',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['heading', 'paragraph', 'bullets', 'numbers', 'table', 'callout', 'pageBreak', 'spacer'] },
            title: { type: 'string', description: 'callout 提示框标题' },
            text: { type: 'string' },
            level: { type: 'number', description: 'heading 为 1-3；列表项为 0-2' },
            align: { type: 'string', enum: ['left', 'center', 'right', 'justify'] },
            bold: { type: 'boolean' },
            italic: { type: 'boolean' },
            color: { type: 'string', description: '十六进制颜色，如 1F3864' },
            size: { type: 'number', description: '字号（磅）' },
            items: { type: 'array', items: {}, description: 'bullets/numbers 的条目，字符串或 {text, level}' },
            headers: { type: 'array', items: {}, description: '表格表头' },
            rows: { type: 'array', items: { type: 'array' }, description: '表格数据行' },
            widths: { type: 'array', items: { type: 'number' }, description: '列宽比例' },
            caption: { type: 'string', description: '表格标题' },
            numericColumns: { type: 'array', items: { type: 'number' }, description: '按列索引右对齐的数字列' },
          },
          additionalProperties: true,
        },
      },
      overwrite: { type: 'boolean', description: '目标已存在时是否覆盖，默认 false' },
      header: { type: 'string', description: '页眉文本（Word/PDF）' },
      footer: { type: 'string', description: '页脚文本（Word/PDF）' },
      pageNumbers: { type: 'boolean', description: '是否写入页码，默认 true' },
    },
    required: ['path', 'blocks'],
    additionalProperties: false,
  }
  const pptxRun = {
    type: 'object',
    properties: {
      text: { type: 'string' },
      color: { type: 'string', description: '六位十六进制颜色' },
      size: { type: 'number', minimum: 1, maximum: 400, description: '字号（磅）' },
      bold: { type: 'boolean' },
      italic: { type: 'boolean' },
      font: { type: 'string', description: '字体名' },
    },
    required: ['text'],
    additionalProperties: false,
  }
  const pptxChart = {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['column', 'bar', 'line', 'area', 'pie', 'doughnut'] },
      categories: { type: 'array', minItems: 1, items: { type: 'string' } },
      series: {
        type: 'array', minItems: 1,
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            values: { type: 'array', items: { type: 'number' }, description: '数值个数须与分类相同' },
          },
          required: ['values'],
          additionalProperties: false,
        },
      },
      showValues: { type: 'boolean' },
      numberFormat: { type: 'string', description: '如 0.0% 或 #,##0.00' },
    },
    required: ['categories', 'series'],
    additionalProperties: false,
  }
  const pptxElement = {
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['text', 'shape', 'line', 'image', 'chart', 'table'] },
      name: { type: 'string', description: '对象名称，便于读回和后续定位' },
      x: { type: 'number', minimum: 0, maximum: 100, description: '左侧位置，占页面宽度百分比' },
      y: { type: 'number', minimum: 0, maximum: 100, description: '顶部位置，占页面高度百分比' },
      w: { type: 'number', minimum: 0, maximum: 100, description: '宽度，占页面宽度百分比' },
      h: { type: 'number', minimum: 0, maximum: 100, description: '高度，占页面高度百分比' },
      text: { type: 'string' },
      runs: { type: 'array', items: { oneOf: [{ type: 'string' }, pptxRun] }, description: '富文本片段，可为字符串或带样式的对象' },
      align: { type: 'string', enum: ['left', 'center', 'right', 'justify'] },
      anchor: { type: 'string', enum: ['top', 'center', 'bottom'] },
      size: { type: 'number', minimum: 1, maximum: 400, description: '字号（磅）' },
      color: { type: 'string', description: '文字或线条颜色' },
      bold: { type: 'boolean' },
      italic: { type: 'boolean' },
      font: { type: 'string', description: '字体名' },
      preset: { type: 'string', description: '原生形状名，如 rect、roundRect、ellipse、rightArrow' },
      fill: { type: 'string', description: '填充颜色，写 none 表示透明' },
      stroke: { type: 'string', description: '描边颜色，写 none 表示无描边' },
      strokeWidth: { type: 'number', minimum: 0, description: '描边宽度或线宽（磅）' },
      opacity: { type: 'number', minimum: 0, maximum: 1 },
      rotation: { type: 'number', minimum: -360, maximum: 360, description: '旋转角度' },
      arrow: { oneOf: [{ type: 'boolean' }, { type: 'string', enum: ['start', 'end', 'both', 'none'] }] },
      flipY: { type: 'boolean' },
      image: { type: 'string', description: '工作区内 PNG/JPEG 图片路径' },
      alt: { type: 'string', description: '图片替代文字' },
      fit: { type: 'string', enum: ['contain', 'cover'] },
      chart: pptxChart,
      headers: { type: 'array', items: {} },
      rows: { type: 'array', items: { type: 'array' } },
      widths: { type: 'array', items: { type: 'number' } },
      note: { type: 'string' },
    },
    required: ['type', 'x', 'y', 'w', 'h'],
    additionalProperties: false,
  }
  const pptxAutoBlock = {
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['text', 'metric', 'image', 'chart', 'table'] },
      title: { type: 'string' },
      text: { type: 'string' },
      value: {},
      label: { type: 'string' },
      note: { type: 'string' },
      size: { type: 'number', minimum: 8, maximum: 120 },
      color: { type: 'string' },
      image: { type: 'string' },
      alt: { type: 'string' },
      fit: { type: 'string', enum: ['contain', 'cover'] },
      chart: pptxChart,
      headers: { type: 'array', items: {} },
      rows: { type: 'array', items: { type: 'array' } },
      widths: { type: 'array', items: { type: 'number' } },
    },
    additionalProperties: false,
  }
  return {
    [TOOL_DOCX]: {
      description: '生成 Word 文档（.docx）：标题、副标题、段落、项目符号、编号、提示框、表格、页眉页脚、页码与分页。'
        + '不需要安装 Office 或 LibreOffice；文件路径相对会话工作区，主文件名必须使用中文，例如 工艺说明.docx。生成前会做完整性检查。',
      parameters: docxParameters,
    },
    [TOOL_XLSX]: {
      description: '生成 Excel 工作簿（.xlsx），支持多工作表、自适应行列、数据条、筛选、冻结表头和跨页打印。公式打开时重算，可附缓存值；主文件名必须使用中文，例如 物料清单.xlsx。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输出路径（相对工作区），主文件名必须使用中文并使用 .xlsx 扩展名，例如 物料清单.xlsx' },
          title: { type: 'string', description: '工作簿标题，写入文档属性' },
          author: { type: 'string', description: '作者' },
          sheets: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: '工作表名（≤31 字符）' },
                title: { type: 'string', description: '表内大标题行（自动合并）' },
                headers: { type: 'array', items: {}, description: '表头行' },
                rows: { type: 'array', items: { type: 'array' }, description: '公式用 = 开头或 {formula, cached}。标题和表头各占一行，均有时从第 3 行开始写数据' },
                widths: { type: 'array', items: { type: 'number' }, description: '列宽（字符数），默认按内容估算' },
                formats: { type: 'array', items: { type: 'string' }, description: '每列数字格式，如 #,##0.00、0.0%' },
                freezeHeader: { type: 'boolean', description: '冻结表头，默认 true' },
                autoFilter: { type: 'boolean', description: '表头自动筛选，默认 true' },
                dataBars: { type: 'array', items: { type: 'integer', minimum: 0 }, description: '数据条列索引，从 0 开始' },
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
      description: '生成 PowerPoint（.pptx）：按内容自动编排或按百分比自由摆放文字、图片、图表、表格、指标和图形。页面不依赖固定主题，可逐页设置背景、文字与强调色。长内容自动分页。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '输出路径（相对工作区），主文件名必须使用中文并使用 .pptx 扩展名，例如 评审报告.pptx' },
          title: { type: 'string', description: '演示文稿标题（写入页脚与封面）' },
          subtitle: { type: 'string', description: '副标题（封面缺省时使用）' },
          author: { type: 'string', description: '作者，写入文档属性' },
          date: { type: 'string', description: '日期，写入封面与文档属性' },
          theme: { type: 'string', enum: ['consulting', 'midnight', 'academic', 'industrial'], description: '兼容旧稿的基础配色，可被页面 background/color/accent 覆盖' },
          ratio: { type: 'string', description: '页面比例，如 16:9、4:3、9:16，默认 16:9' },
          pageNumbers: { type: 'boolean', description: '是否显示页码与进度线，默认 false；PPT 由内容决定是否需要页脚' },
          background: { type: 'string', description: '整份稿件画布颜色，六位十六进制色值' },
          color: { type: 'string', description: '整份稿件默认文字颜色' },
          accent: { type: 'string', description: '整份稿件默认强调色' },
          autoCover: { type: 'boolean', description: '旧版式的自动封面开关；auto/canvas 页面默认不补封面' },
          slides: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['cover', 'agenda', 'section', 'bullets', 'cards', 'kpi', 'table', 'process', 'image', 'chart', 'closing', 'auto', 'canvas'], description: 'auto 按内容排版；canvas 用 elements 自由摆放；旧版式仍兼容' },
                title: { type: 'string' },
                subtitle: { type: 'string' },
                kicker: { type: 'string', description: '标题上方的短标签，如 “01 · 零件构成”' },
                number: { type: 'string', description: '章节号，默认按章节顺序编号' },
                bullets: { type: 'array', items: {}, description: '要点或图片旁注，字符串或 {title, note}' },
                items: { type: 'array', items: {}, description: '目录用 {title, note}，KPI 用 {label, value, note}，首项重点展示' },
                cards: { type: 'array', items: {}, description: '字符串或 {title, note}，每页最多 4 张' },
                steps: { type: 'array', items: {}, description: '字符串或 {title, note}，每页最多 5 步' },
                headers: { type: 'array', items: {}, description: '表格表头' },
                rows: { type: 'array', items: { type: 'array' }, description: '表格数据行' },
                widths: { type: 'array', items: { type: 'number' }, description: '表格列宽比例' },
                note: { type: 'string', description: '表格下方注释' },
                takeaway: { type: 'string', description: '要点、图片或图表页底部的结论' },
                meta: { type: 'array', items: {}, description: '封面底部信息行' },
                contact: { type: 'string', description: '结尾页联系方式' },
                image: { type: 'string', description: '工作区内 PNG/JPEG 图片路径，图片页或封面/章节/结尾页使用' },
                alt: { type: 'string', description: '图片替代文字' },
                caption: { type: 'string', description: '图片或图表说明' },
                chart: pptxChart,
                blocks: { type: 'array', items: { oneOf: [{ type: 'string' }, pptxAutoBlock] }, description: 'auto 页内容块：text、metric、image、chart、table，按顺序自动组合' },
                elements: { type: 'array', items: pptxElement, description: 'canvas 页元素：x/y/w/h 为页面百分比；支持文字、形状、连线、图片、图表和表格' },
                background: { type: 'string', description: '本页画布颜色' },
                color: { type: 'string', description: '本页默认文字颜色' },
                accent: { type: 'string', description: '本页默认强调色' },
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
    [TOOL_PPTX_EDIT]: {
      description: '编辑已有 PowerPoint 并另存新稿。可按页或对象 ID 替换文字，调整文本框位置尺寸、字号、颜色、粗体和斜体，保留原有页面、图片、图表和其他未改内容。',
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', description: '源 PPTX 路径，相对工作区' },
          path: { type: 'string', description: '另存路径，相对工作区，必须使用中文主文件名和 .pptx 扩展名' },
          overwrite: { type: 'boolean', description: '目标已存在时是否覆盖' },
          edits: { type: 'array', description: '修改项：slide、id、find、replace、x、y、w、h、fontSize、color、bold、italic；位置为页面百分比' },
        },
        required: ['source', 'path', 'edits'],
        additionalProperties: false,
      },
    },
    [TOOL_PDF]: {
      description: '生成 PDF 文档（.pdf）：可搜索的中文文本、标题、列表、提示框、表格、自动分页、跨页表头、页眉页脚和页码。无需 Office 或 LibreOffice；主文件名必须使用中文，例如 检验报告.pdf。',
      parameters: {
        ...docxParameters,
        properties: {
          ...docxParameters.properties,
          path: { type: 'string', description: '输出路径（相对工作区），主文件名必须使用中文并使用 .pdf 扩展名，例如 检验报告.pdf' },
          title: { type: 'string', description: '报告标题' },
        },
      },
    },
    [TOOL_READ]: {
      description: '读取 Word / Excel / PowerPoint 并输出结构化文本。用于生成后自检、读取用户上传的 Office 文档；不修改文件。',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '文件路径，相对工作区（.docx / .xlsx / .pptx）' },
          maxChars: { type: 'number', description: '输出上限字符数，默认 40000' },
          inspect: { type: 'boolean', description: 'PPTX 读取对象明细，包含对象编号、名称、类型与页面百分比位置' },
          slide: { type: 'integer', minimum: 1, description: '仅读取指定 PPTX 页码，从 1 开始；不传则读取全部页面' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
    [TOOL_VALIDATE]: {
      description: '校验 Word / Excel / PowerPoint 文件是否完整：检查内部组成、关联关系和内容声明是否齐全。'
        + '用于交付前确认文件不会提示“需要修复”。只做结构校验，不判断版式效果。',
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
    author: config && typeof config.author === 'string' && config.author.trim() ? config.author.trim() : 'iuniva',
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
    [TOOL_PPTX_EDIT]: (args, runCtx) => runPptxEdit(args, runCtx),
    [TOOL_PDF]: (args, runCtx) => runPdfCreate(args, runCtx, settings),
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
  TOOL_PPTX_EDIT,
  TOOL_PDF,
  TOOL_READ,
  TOOL_VALIDATE,
  resolveInWorkspace,
  resolveOutput,
}
module.exports.default = { apply }
