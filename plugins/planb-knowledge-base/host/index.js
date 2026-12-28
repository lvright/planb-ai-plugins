'use strict'

/**
 * iuniva 知识库 —— 宿主半部（main process），多知识库（数据集）版。
 *
 * 管理多个知识库（数据集）的名称、简介、资料范围（可多目录）与分块配置；按类型做
 * 正文/元数据抽取（MD/TXT/CSV/JSON/HTML/DOCX/XLSX/PDF、STEP/IGES/DXF/DWG/STL/SVG，以及
 * KiCad/立创EDA/Gerber/Excellon 等 PCB/EDA 工程与 PLC/CNC 程序格式）；
 * 训练（增量扫描 + 分块）后持久化到 <workspace>/.planb-kb/datasets.json 与
 * data/<id>/index.json；以 BM25（中文二元词 + 拉丁词）跨库检索，可选由宿主模型做
 * 带引用的 RAG 问答；最后通过 loopback HTTP 路由把能力交给渲染层页面，并注册 Agent 工具。
 *
 * 契约：只用标准库。宿主 ctx 的每一项都做存在性判断，缺失时降级而不是抛错。
 * 诚实边界：抽取是“文本层”级别的——STEP/IGES/DWG 不做几何解析，PDF 只做文本层
 * （扫描件没有可抽取文字），都通过 confidence 字段如实标注。
 */

const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const crypto = require('node:crypto')
const kg = require('./kg')
let ocrModule = null
try { ocrModule = require('./ocr') } catch { ocrModule = null }
let recognizeModule = null
try { recognizeModule = require('./recognize') } catch { recognizeModule = null }
let previewModule = null
try { previewModule = require('./preview') } catch { previewModule = null }
let aiModule = null
try { aiModule = require('./ai') } catch { aiModule = null }
let modelGeometryModule = null
try { modelGeometryModule = require('./model_geometry') } catch { modelGeometryModule = null }
let engineeringModule = null
try { engineeringModule = require('./engineering') } catch { engineeringModule = null }

const PLUGIN_ID = 'planb-knowledge-base'
const INDEX_DIR = '.planb-kb'
const INDEX_VERSION = 6
/** 抽取器 schema 版本；升级后增量训练会重新抽取缓存文件，而不是只复用旧分段。 */
const EXTRACT_VERSION = 13
/** host 侧构建标记：改完 host.js 必须完全退出应用才生效（宿主不清 require 缓存）。 */
const HOST_BUILD = '2026-12-29 03:08'
/** 模型几何/特征 meta 结构版本；升级后增量训练会补算缓存里的三维模型 */
const MODEL_GEOMETRY_VERSION = 2
const MAX_FILES = 12000
const MAX_DEPTH = 10
// 按格式分级的单文件上限：DXF/STEP/IGES 走流式解析，只受内存与扫描时间约束；
// PDF/Office 需要整文件缓冲，上限收紧；DWG/STL 只读文件头，放宽到几乎不限。
const MAX_STREAM_BYTES = 256 * 1024 * 1024
const MAX_BUFFER_BYTES = 24 * 1024 * 1024
const MAX_BINARY_BYTES = 256 * 1024 * 1024
const MAX_IMAGE_BYTES = 24 * 1024 * 1024
const CHUNK_SIZE = 720
const CHUNK_OVERLAP = 120

/** 单文件上限：不同抽取器对内存的占用差别很大，不能用同一个数字。 */
function maxBytesFor(ext, kind) {
  if (ext === 'dxf' || ext === 'step' || ext === 'stp' || ext === 'iges' || ext === 'igs') return MAX_STREAM_BYTES
  if (ext === 'dwg' || ext === 'stl') return MAX_BINARY_BYTES
  if (kind === 'image') return MAX_IMAGE_BYTES
  if (ext === 'pdf' || ext === 'docx' || ext === 'xlsx' || ext === 'svg') return MAX_BUFFER_BYTES
  return MAX_BUFFER_BYTES
}

const DOC_FORMATS = {
  md: 'Markdown', markdown: 'Markdown', txt: '纯文本', log: '日志', csv: 'CSV', tsv: 'TSV',
  json: 'JSON', yaml: 'YAML', yml: 'YAML', html: 'HTML', htm: 'HTML',
  docx: 'Word 文档', xlsx: 'Excel 表格', pdf: 'PDF',
}
const DRAWING_FORMATS = {
  step: 'STEP 三维模型', stp: 'STEP 三维模型', iges: 'IGES 曲面模型', igs: 'IGES 曲面模型',
  dxf: 'DXF 二维图纸', dwg: 'DWG 二维图纸', stl: 'STL 网格模型', svg: 'SVG 矢量图',
}
const IMAGE_FORMATS = {
  png: 'PNG 图片', jpg: 'JPEG 图片', jpeg: 'JPEG 图片', webp: 'WebP 图片', gif: 'GIF 图片', bmp: 'BMP 图片',
}
const IMAGE_MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp',
}
// PCB / EDA 工程按图纸检索，PLC / CNC 程序按文档检索；保持既有 kind 取值，避免界面和工具筛选口径分裂。
const PCB_FORMATS = engineeringModule ? engineeringModule.PCB_FORMATS : {}
const PLC_FORMATS = engineeringModule ? engineeringModule.PLC_FORMATS : {}
const CNC_FORMATS = engineeringModule ? engineeringModule.CNC_FORMATS : {}
const PROGRAM_FORMATS = engineeringModule ? engineeringModule.PROGRAM_FORMATS : {}
const isPcbExt = (ext) => Boolean(PCB_FORMATS[ext])
const isProgramExt = (ext) => Boolean(PROGRAM_FORMATS[ext])
const isSupportedExt = (ext) => Boolean(DOC_FORMATS[ext] || DRAWING_FORMATS[ext] || IMAGE_FORMATS[ext] || PCB_FORMATS[ext] || PROGRAM_FORMATS[ext])
const formatLabelOf = (ext) => DOC_FORMATS[ext] || DRAWING_FORMATS[ext] || IMAGE_FORMATS[ext] || PCB_FORMATS[ext] || PROGRAM_FORMATS[ext] || ext
const KIND_OF = (ext) => (DRAWING_FORMATS[ext] || PCB_FORMATS[ext] ? 'drawing' : IMAGE_FORMATS[ext] ? 'image' : 'doc')
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.cache', '.next', 'target', '__pycache__',
  INDEX_DIR, '.venv', 'venv', 'Library', '.idea', '.vscode', 'coverage', '.turbo',
])

const nowIso = () => new Date().toISOString()

function ensureDir(dir) {
  try { fs.mkdirSync(dir, { recursive: true }) } catch {}
}

function readText(file) {
  return fs.readFileSync(file, 'utf8')
}

function isDir(p) {
  try { return fs.statSync(p).isDirectory() } catch { return false }
}

/** 只读文件头：大文件按字节读固定长度，避免为了版本号把整个文件读进内存。 */
function readHead(file, bytes) {
  const size = Math.max(0, Number(bytes) || 0)
  const buffer = Buffer.alloc(size)
  let fd = null
  try {
    fd = fs.openSync(file, 'r')
    const read = fs.readSync(fd, buffer, 0, size, 0)
    return buffer.subarray(0, read)
  } catch {
    return Buffer.alloc(0)
  } finally {
    if (fd !== null) { try { fs.closeSync(fd) } catch {} }
  }
}

// AutoCAD 的 $DWGCODEPAGE 取值 → Node TextDecoder 支持的编码
const DXF_CODEPAGES = {
  ANSI_936: 'gb18030',
  ANSI_950: 'big5',
  ANSI_932: 'shift_jis',
  ANSI_949: 'euc-kr',
  ANSI_1252: 'windows-1252',
  ANSI_1251: 'windows-1251',
  ANSI_874: 'windows-874',
  ANSI_65001: 'utf-8',
  UTF8: 'utf-8',
}

/** 判断 DXF 的文字编码：优先 header 的 $DWGCODEPAGE，未声明时按 UTF-8 能否严格解码回退 GB18030。 */
function detectDxfEncoding(file) {
  const head = readHead(file, 1024 * 1024)
  const latin = head.toString('latin1')
  const declaredMatch = /\$DWGCODEPAGE\s*[\r\n]+\s*3\s*[\r\n]+\s*([A-Za-z0-9_]+)/.exec(latin)
  const code = declaredMatch ? declaredMatch[1].toUpperCase() : ''
  const declared = DXF_CODEPAGES[code] || ''
  const acadMatch = /\$ACADVER\s*[\r\n]+\s*1\s*[\r\n]+\s*(AC\d{4})/.exec(latin)
  const acadVersion = acadMatch ? acadMatch[1] : ''
  let utf8Strict = true
  try { new TextDecoder('utf-8', { fatal: true }).decode(head) } catch { utf8Strict = false }
  // DXF R2007（AC1021）起文字统一按 UTF-8 存储，此时 $DWGCODEPAGE 只是历史遗留
  if (acadVersion && Number(acadVersion.slice(2)) >= 1021 && utf8Strict) {
    return { encoding: 'utf-8', label: 'UTF-8（' + acadVersion + ' 起为 UTF-8）' }
  }
  if (!declared) {
    if (utf8Strict) return { encoding: 'utf-8', label: 'UTF-8（未声明，按 UTF-8 读取）' }
    if (/[^\x00-\x7F]/.test(latin)) return { encoding: 'gb18030', label: 'GB18030（未声明，按 GBK 兼容读取）' }
    return { encoding: 'utf-8', label: 'ASCII' }
  }
  // 声明了 ANSI_936 但也可能是新版 CAD 直接写 UTF-8：声明编码解出大量替换字符时优先 UTF-8
  if (declared !== 'utf-8') {
    const decoded = new TextDecoder(declared).decode(head)
    const replacements = (decoded.match(/\uFFFD/g) || []).length
    if (replacements > 8 && utf8Strict) return { encoding: 'utf-8', label: 'UTF-8（声明 ' + code + '，内容按 UTF-8 读取）' }
  }
  return { encoding: declared, label: (declared === 'utf-8' ? 'UTF-8' : declared) + '（$DWGCODEPAGE ' + code + '）' }
}

/**
 * 同步流式按行读取：大 DXF/STEP 不整体读入内存，只在内存里保留一行与处理器的状态。
 * 块大小 1 MB，对 100 MB 级图纸也只占常量内存。
 */
function forEachLine(file, onLine, options = {}) {
  const chunkSize = Number(options.chunkSize) > 0 ? Number(options.chunkSize) : 1024 * 1024
  const encoding = options.encoding || 'utf-8'
  const fd = fs.openSync(file, 'r')
  const buffer = Buffer.allocUnsafe(chunkSize)
  // TextDecoder 的流式模式能保住跨块的多字节字符；编码按调用方给的 code page 选择
  const decoder = new TextDecoder(encoding)
  let carry = ''
  try {
    let read = 0
    while ((read = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
      carry += decoder.decode(buffer.subarray(0, read), { stream: true })
      let start = 0
      let index = carry.indexOf('\n', start)
      while (index >= 0) {
        const line = carry.endsWith('\r', index) ? carry.slice(start, index - 1) : carry.slice(start, index)
        onLine(line)
        start = index + 1
        index = carry.indexOf('\n', start)
      }
      carry = start ? carry.slice(start) : carry
    }
    carry += decoder.decode()
    if (carry) onLine(carry.endsWith('\r') ? carry.slice(0, -1) : carry)
  } finally {
    try { fs.closeSync(fd) } catch {}
  }
}

function tokenize(text) {
  // NFKC 把全角字母/数字转半角，直径符号统一成 phi，检索「ＳＵＳ３０４ / Φ5.5」也能命中
  const lower = String(text || '').normalize('NFKC').toLowerCase().replace(/[φø⌀∅]/g, 'phi')
  const out = []
  const latin = lower.match(/[a-z0-9][a-z0-9_.+#-]*/g) || []
  // 单字符拉丁词（如 "e:" / "a"）没有检索价值，只会制造噪声命中
  for (const word of latin) {
    if (word.length < 2) continue
    out.push(word)
    // 文件名/料号里的分隔符要拆开：finger_joint_v6 → finger / joint / v6
    if (/[_.+#/-]/.test(word)) {
      for (const part of word.split(/[_.+#/-]+/)) {
        if (part.length >= 2) out.push(part)
      }
    }
  }
  const runs = lower.match(/[\u3400-\u9fff\uf900-\ufaff]+/g) || []
  for (const run of runs) {
    if (run.length === 1) { out.push(run); continue }
    for (let i = 0; i < run.length - 1; i += 1) out.push(run.slice(i, i + 2))
  }
  return out
}

function uniqueTokens(text) {
  return Array.from(new Set(tokenize(text)))
}

/**
 * 文件名归一化：NFKC（全角转半角）+ 小写 + 去掉分隔符。
 * 让「T301-main」「t301_main」「Ｔ３０１－ＭＡＩＮ」都能互相命中，不依赖分词结果。
 */
function normalizeName(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s._\-+#'"!@$%^&*()[\]{}<>?,，。；;：:、|\\/]+/g, '')
}

function normalizeSpace(text) {
  return String(text || '').replace(/\r\n?/g, '\n').replace(/[ \t\u00a0]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

function truncate(text, max) {
  const value = String(text || '')
  return value.length > max ? value.slice(0, max) + '\n…（内容已截断）' : value
}

function decodeEntities(text) {
  return String(text)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_m, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
}

function stripTags(xml) {
  return decodeEntities(String(xml).replace(/<[^>]+>/g, ' '))
}

function unzipEntries(buffer) {
  const entries = new Map()
  let eocd = -1
  const floor = Math.max(0, buffer.length - 66000)
  for (let i = buffer.length - 22; i >= floor; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) return entries
  const count = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  for (let i = 0; i < count; i += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) break
    const method = buffer.readUInt16LE(offset + 10)
    const compressed = buffer.readUInt32LE(offset + 20)
    const nameLen = buffer.readUInt16LE(offset + 28)
    const extraLen = buffer.readUInt16LE(offset + 30)
    const commentLen = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLen)
    try {
      const localNameLen = buffer.readUInt16LE(localOffset + 26)
      const localExtraLen = buffer.readUInt16LE(localOffset + 28)
      const start = localOffset + 30 + localNameLen + localExtraLen
      const raw = buffer.subarray(start, start + compressed)
      // 单个 zip 成员解压上限，避免压缩炸弹把主进程内存顶满
      entries.set(name, method === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: 64 * 1024 * 1024 }))
    } catch {
      // 单个成员损坏不应让整份文档失败。
    }
    offset += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

function extractDocx(file) {
  const entries = unzipEntries(fs.readFileSync(file))
  const body = entries.get('word/document.xml')
  if (!body) return { text: '', meta: {}, confidence: 'low', note: 'docx 缺少 word/document.xml' }
  const xml = body.toString('utf8')
  const text = decodeEntities(
    xml
      .replace(/<w:tab[^>]*\/>/g, '\t')
      .replace(/<w:br[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<\/w:tc>/g, '\t')
      .replace(/<[^>]+>/g, ''),
  )
  const tables = []
  const tablePattern = /<w:tbl>[\s\S]*?<\/w:tbl>/g
  let tableMatch
  while ((tableMatch = tablePattern.exec(xml))) {
    const rows = []
    for (const rowXml of tableMatch[0].split(/<\/w:tr>/)) {
      if (!rowXml.includes('<w:tc')) continue
      const cells = rowXml.split(/<\/w:tc>/).map((cell) => decodeEntities(
        cell
          .replace(/<w:tab[^>]*\/>/g, ' ')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim(),
      ))
      if (cells.some((item) => item)) rows.push(cells)
    }
    if (rows.length) tables.push({ name: '表格 ' + (tables.length + 1), rows: rows.slice(0, 400) })
  }
  return { text: normalizeSpace(text), meta: tables.length ? { tables } : {}, confidence: 'high' }
}

function extractXlsx(file) {
  const entries = unzipEntries(fs.readFileSync(file))
  const shared = entries.get('xl/sharedStrings.xml')
  const strings = []
  if (shared) {
    const xml = shared.toString('utf8')
    const pattern = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g
    let match
    while ((match = pattern.exec(xml))) strings.push(decodeEntities(match[1]))
  }
  const lines = []
  const tables = []
  const columnIndex = (letters) => {
    let index = 0
    for (const char of String(letters || '')) index = index * 26 + (char.charCodeAt(0) - 64)
    return Math.max(0, index - 1)
  }
  for (const [name, data] of entries) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) continue
    const xml = data.toString('utf8')
    const sheetRows = []
    const rowPattern = /<row[\s\S]*?<\/row>/g
    let row
    while ((row = rowPattern.exec(xml))) {
      const cells = []
      const cellPattern = /<c([^>]*)>([\s\S]*?)<\/c>/g
      let cell
      while ((cell = cellPattern.exec(row[0]))) {
        const attrs = cell[1]
        const body = cell[2]
        const ref = /\br="([A-Z]+)\d+"/.exec(attrs)
        const index = ref ? columnIndex(ref[1]) : cells.length
        const valueMatch = /<v>([\s\S]*?)<\/v>/.exec(body)
        const inlineMatch = /<is>[\s\S]*?<t(?:\s[^>]*)?>([\s\S]*?)<\/t>[\s\S]*?<\/is>/.exec(body)
        let value = ''
        if (inlineMatch) value = decodeEntities(inlineMatch[1])
        else if (valueMatch) {
          const raw = valueMatch[1]
          const typeAttr = /\bt="([^"]+)"/.exec(attrs)
          value = typeAttr && typeAttr[1] === 's' ? strings[Number(raw)] ?? '' : decodeEntities(raw)
        }
        cells[index] = String(value || '').replace(/\s+/g, ' ').trim()
      }
      const line = cells.filter((item) => item !== '').join('\t')
      if (line) lines.push(line)
      if (cells.some((item) => item)) sheetRows.push(cells)
    }
    if (sheetRows.length) tables.push({ name: name.replace(/^xl\/worksheets\/|\.xml$/g, ''), rows: sheetRows.slice(0, 1200) })
  }
  return { text: normalizeSpace(lines.join('\n')), meta: { sheets: countSheets(entries), tables: tables.slice(0, 12) }, confidence: lines.length ? 'high' : 'low' }
}

function countSheets(entries) {
  let count = 0
  for (const name of entries.keys()) if (/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) count += 1
  return count
}

function unescapePdfString(input) {
  return String(input)
    .replace(/\\([nrtbf])/g, (_m, c) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[c] || c))
    .replace(/\\([0-7]{1,3})/g, (_m, oct) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\(.)/g, '$1')
}

/** PDF 的 /Title 等元数据可能是 UTF-16BE（带 FE FF BOM）或 UTF-8 BOM，统一解成可读文本。 */
function decodePdfMetaString(input) {
  const value = unescapePdfString(input)
  const bytes = Buffer.from(value, 'latin1')
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    const body = Buffer.from(bytes.subarray(2, bytes.length - ((bytes.length - 2) % 2)))
    try { body.swap16() } catch { return value }
    return body.toString('utf16le')
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return bytes.subarray(3).toString('utf8')
  }
  return value
}

/** 遍历 PDF 的间接对象；带 stream 的对象连同数据区间一起记录。 */
function collectPdfObjects(buffer) {
  const latin = buffer.toString('latin1')
  const objects = new Map()
  const pattern = /(\d+)\s+0\s+obj\b/g
  let match
  while ((match = pattern.exec(latin))) {
    const number = Number(match[1])
    const bodyStart = pattern.lastIndex
    const streamAt = latin.indexOf('stream', bodyStart)
    const endObjAt = latin.indexOf('endobj', bodyStart)
    if (streamAt >= 0 && (endObjAt < 0 || streamAt < endObjAt) && !/endstream/.test(latin.slice(bodyStart, streamAt))) {
      let dataStart = streamAt + 6
      if (latin[dataStart] === '\r') dataStart += 1
      if (latin[dataStart] === '\n') dataStart += 1
      const endStreamAt = latin.indexOf('endstream', dataStart)
      if (endStreamAt < 0) { pattern.lastIndex = bodyStart; continue }
      const header = latin.slice(bodyStart, streamAt)
      const lengthMatch = /\/Length\s+(\d+)/.exec(header)
      let dataEnd = endStreamAt
      if (lengthMatch) {
        const length = Number(lengthMatch[1])
        if (length >= 0 && dataStart + length <= latin.length) dataEnd = dataStart + length
      }
      objects.set(number, { number, header, stream: { start: dataStart, end: dataEnd } })
      pattern.lastIndex = endStreamAt + 9
      continue
    }
    objects.set(number, { number, header: latin.slice(bodyStart, endObjAt >= 0 ? endObjAt : bodyStart + 4000), stream: null })
    pattern.lastIndex = endObjAt >= 0 ? endObjAt + 6 : bodyStart + 1
  }
  return { latin, objects }
}

function pdfStreamBytes(buffer, object) {
  if (!object || !object.stream) return null
  const raw = buffer.subarray(object.stream.start, object.stream.end)
  if (/\/Filter\s*(?:\[\s*)?\/FlateDecode/.test(object.header)) {
    try { return zlib.inflateSync(raw, { maxOutputLength: 32 * 1024 * 1024 }) } catch { return null }
  }
  if (/\/Filter\s*\/ASCIIHexDecode/.test(object.header)) {
    try {
      const text = raw.toString('latin1').replace(/[^0-9A-Fa-f>]/g, '').replace(/>+$/, '')
      return Buffer.from(text, 'hex')
    } catch { return null }
  }
  if (!/\/Filter\b/.test(object.header)) return raw
  return null
}

/** 解析 ToUnicode CMap：把 CID 码点映射回 Unicode（中文 CAD 导出 PDF 常用）。 */
function parsePdfCMap(text) {
  const map = new Map()
  const decodeHex = (hex) => {
    let out = ''
    for (let index = 0; index + 3 < hex.length; index += 4) out += String.fromCharCode(parseInt(hex.slice(index, index + 4), 16))
    return out
  }
  const charBlocks = text.match(/beginbfchar[\s\S]*?endbfchar/g) || []
  for (const block of charBlocks) {
    const pattern = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g
    let match
    while ((match = pattern.exec(block))) {
      try { map.set(parseInt(match[1], 16), decodeHex(match[2])) } catch {}
    }
  }
  const rangeBlocks = text.match(/beginbfrange[\s\S]*?endbfrange/g) || []
  for (const block of rangeBlocks) {
    const pattern = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g
    let match
    while ((match = pattern.exec(block))) {
      const low = parseInt(match[1], 16)
      const high = parseInt(match[2], 16)
      const base = parseInt(match[3], 16)
      const span = Math.min(high - low, 400)
      for (let code = 0; code <= span; code += 1) map.set(low + code, String.fromCharCode(base + code))
    }
  }
  return map
}

/** PDF 十六进制字符串解码：逐字符按 2 字节 CID 查 ToUnicode，单字符缺失不影响整串。 */
function decodePdfHex(hex, cmap, stats) {
  const clean = String(hex || '').replace(/[^0-9A-Fa-f]/g, '')
  if (!clean) return ''
  const track = (char) => {
    if (!stats) return char
    stats.total += 1
    if (char === undefined || char === null) { stats.missing += 1; return '\uFFFD' }
    return char
  }
  if (clean.length % 4 === 0) {
    const twoByte = []
    let mapped = 0
    for (let index = 0; index < clean.length; index += 4) {
      const char = cmap.get(parseInt(clean.slice(index, index + 4), 16))
      if (char !== undefined) mapped += 1
      twoByte.push(char === undefined ? '\uFFFD' : char)
    }
    if (stats) { stats.total += twoByte.length; stats.missing += twoByte.length - mapped }
    if (mapped > 0) return twoByte.join('')
    if (stats) stats.total = Math.max(0, stats.total - twoByte.length)
  }
  const oneByte = []
  for (let index = 0; index + 1 < clean.length; index += 2) {
    const code = parseInt(clean.slice(index, index + 2), 16)
    const char = cmap.get(code)
    const literal = char !== undefined ? char : code >= 32 && code < 127 ? String.fromCharCode(code) : ''
    if (literal) oneByte.push(track(literal))
  }
  return oneByte.join('')
}

/** 解压并解析 PDF 文本层：支持 CID/ToUnicode 中文、Tj/TJ 与换行定位。 */
function extractPdf(file) {
  const buffer = fs.readFileSync(file)
  const { latin, objects } = collectPdfObjects(buffer)
  const meta = {}
  const title = /\/Title\s*\(([^)]*)\)/.exec(latin)
  if (title) meta.title = decodeEntities(decodePdfMetaString(title[1]))
  const author = /\/Author\s*\(([^)]*)\)/.exec(latin)
  if (author) meta.author = decodeEntities(decodePdfMetaString(author[1]))
  const producer = /\/Producer\s*\(([^)]*)\)/.exec(latin)
  if (producer) meta.producer = unescapePdfString(producer[1])
  const pages = (latin.match(/\/Type\s*\/Page[^s]/g) || []).length
  if (pages) meta.pages = pages

  const decoded = new Map()
  let decodedBytes = 0
  for (const object of objects.values()) {
    if (!object.stream) continue
    if (decoded.size >= 400 || decodedBytes >= 96 * 1024 * 1024) break
    const bytes = pdfStreamBytes(buffer, object)
    if (!bytes) continue
    decodedBytes += bytes.length
    decoded.set(object.number, bytes.toString('latin1'))
  }
  const cmap = new Map()
  for (const text of decoded.values()) {
    if (text.includes('beginbfchar') || text.includes('beginbfrange')) {
      for (const [code, char] of parsePdfCMap(text)) if (!cmap.has(code)) cmap.set(code, char)
    }
  }
  if (cmap.size) meta.unicodeMap = cmap.size
  const glyphStats = { total: 0, missing: 0 }

  const lines = []
  const textPattern = /\[(?:[^\]\\]|\\.)*\]\s*TJ|<[0-9A-Fa-f\s]+>\s*Tj|\((?:\\.|[^\\()])*\)\s*Tj|(?:Td|TD|T\*|Tm|ET)\b/g
  for (const text of decoded.values()) {
    if (!/BT[\s\S]*?(?:Tj|TJ)/.test(text)) continue
    let current = ''
    const flush = () => {
      const value = current.replace(/\s+/g, ' ').trim()
      if (value) lines.push(value)
      current = ''
    }
    let match
    textPattern.lastIndex = 0
    while ((match = textPattern.exec(text))) {
      const token = match[0]
      if (/^(?:Td|TD|T\*|Tm|ET)$/.test(token)) { flush(); continue }
      const array = /^\[([\s\S]*)\]\s*TJ$/.exec(token)
      if (array) {
        const inner = array[1]
        const stringPattern = /<([0-9A-Fa-f\s]+)>|\(((?:\\.|[^\\()])*)\)/g
        let part
        while ((part = stringPattern.exec(inner))) {
          if (part[1]) current += decodePdfHex(part[1], cmap, glyphStats)
          else if (part[2] !== undefined) current += unescapePdfString(part[2])
        }
        continue
      }
      const hex = /^<([0-9A-Fa-f\s]+)>\s*Tj$/.exec(token)
      if (hex) { current += decodePdfHex(hex[1], cmap, glyphStats); continue }
      const literal = /^\(((?:\\.|[^\\()])*)\)\s*Tj$/.exec(token)
      if (literal) current += unescapePdfString(literal[1])
    }
    flush()
  }
  const text = normalizeSpace(Array.from(new Set(lines)).join('\n'))
  const missingRatio = glyphStats.total ? glyphStats.missing / glyphStats.total : 0
  if (glyphStats.missing) meta.missingGlyphs = glyphStats.missing
  const confidence = text.length > 40 ? (cmap.size && missingRatio <= 0.15 ? 'high' : 'medium') : 'low'
  const note = text.length > 40
    ? (missingRatio > 0.15 ? 'PDF 字体缺少 ToUnicode 映射，部分字符未能解码；检索命中可能不完整' : undefined)
    : '没有可抽取的文本层（可能是扫描件或纯图形图纸）；扫描件需要 OCR，当前不做'
  return { text: truncate(text, 300000), meta, confidence, note }
}

const ANNOTATION_LAYER = /(title|标题|图框|格式|frame|border|dim|标注|尺寸|center|中心线|hatch|剖面|defpoints|图签|tb$)/i

const TITLE_LABELS = {
  partNo: ['图号', '图样代号', '零件编码', '零件号', '物料编码', '物料号', '料号', '图纸编号', 'part number', 'part no', 'partno', 'part code', 'dwg no', 'drawing no'],
  partName: ['零件名称', '零件名', '图名', '名称', '品名', '件名', 'part name', 'partname', 'name', '零件'],
  material: ['材料/规范', '材料规范', '材料', '材质', 'material/spec', 'material', 'spec', '规格/材质'],
  scale: ['比例', 'scale'],
  sheet: ['图幅', '幅面', '页次', '页号', 'sheet', '页码'],
  weight: ['重量', 'weight'],
  designer: ['编制', '设计', '制图', '绘图', 'designer', 'prepared by', 'drawn by'],
  checker: ['审核', '校对', '批准', 'checker', 'verified by', 'approved by'],
  date: ['日期', 'date'],
  version: ['工序版次', '图纸版次', '版本号', '版本', '版次', 'revision', 'rev'],
  company: ['公司名称', '企业名称', '单位名称', '公司', '企业', 'company'],
  process: ['工序名称', '工序名', '工序', '工艺', 'process name', 'process'],
}

const LABEL_ALIASES = []
for (const [key, labels] of Object.entries(TITLE_LABELS)) {
  for (const label of labels) LABEL_ALIASES.push({ key, label, needle: label.replace(/\s+/g, '').toLowerCase() })
}
LABEL_ALIASES.sort((a, b) => b.needle.length - a.needle.length)

/** 标题栏里常见的字段名/单位词，用于排除“看起来像值、其实是另一个字段名”的文字。 */
const FIELD_WORD_RE = /名称|编码|编号|版本|版次|日期|比例|页次|页码|单位|材质|材料|用量|数量|夹具|客户|零件|重量|审核|设计|编制|校对|批准|工序|工艺|图号|图幅|规格|投影|文件|图样|页码|projection|sheet|scale|material|part|name|number|code|date|revision|tolerance|process|prepared|verified|approved|drawing|qty|quantity|weight|company|customer|mould|mold|unit/i

const ENTITY_HINTS = {
  LINE: '直线段，构成外轮廓、中心线与折断线',
  LWPOLYLINE: '多段线，通常是一段连续轮廓',
  POLYLINE: '多段线（旧版格式）',
  CIRCLE: '圆，常见于孔位、圆角、定位圆',
  ARC: '圆弧，常见于圆角与回转特征',
  TEXT: '单行文字，标题栏与技术要求',
  MTEXT: '多行文字，技术要求说明',
  DIMENSION: '尺寸标注',
  INSERT: '图块引用，对应零件或标准件',
  HATCH: '填充，表示剖面或封闭区域',
  ATTDEF: '图块属性定义（标题栏字段名）',
  ATTRIB: '图块属性值（标题栏字段内容）',
  LEADER: '引线，指引标注',
  MLEADER: '多重引线',
  MULTILEADER: '多重引线',
  TOLERANCE: '形位公差/公差标注',
  SPLINE: '样条曲线，常见于齿轮齿形与自由曲面',
  ELLIPSE: '椭圆',
  POINT: '点',
  SOLID: '实体填充块',
  SEQEND: '图块属性结束标记',
  VERTEX: '多段线顶点',
  '3DFACE': '三维面',
  RAY: '射线',
  XLINE: '构造线',
}

const UNIT_TABLE = {
  0: { name: '未指定', toMm: null },
  1: { name: '英寸', toMm: 25.4 },
  2: { name: '英尺', toMm: 304.8 },
  4: { name: '毫米', toMm: 1 },
  5: { name: '厘米', toMm: 10 },
  6: { name: '米', toMm: 1000 },
  7: { name: '千米', toMm: 1000000 },
  8: { name: '微英寸', toMm: 0.0000254 },
  9: { name: '密耳', toMm: 0.0254 },
  10: { name: '码', toMm: 914.4 },
}

/**
 * 只认「字段名」：完整相等、字段名 + 冒号值、或字段名紧跟 ASCII 值。
 * 中文标题栏常见字间距（「工 序 名」「零 件 名 称」），匹配前先去掉空白；
 * 「材料选用 SUS416F」这类技术要求句子不会被当字段。
 */
function matchFieldLabel(text) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim()
  if (!raw || raw.length > 120) return null
  const compact = raw.replace(/\s+/g, '').toLowerCase()
  if (!compact) return null
  for (const alias of LABEL_ALIASES) {
    const needle = alias.needle
    if (!needle || !compact.startsWith(needle)) continue
    let index = 0
    let matched = 0
    while (index < raw.length && matched < needle.length) {
      if (!/\s/.test(raw[index])) matched += 1
      index += 1
    }
    const restOriginal = raw.slice(index).trim()
    const restCompact = compact.slice(needle.length)
    if (!restCompact) return { key: alias.key, value: '' }
    if (/^[：:]/.test(restOriginal) || /^[：:]/.test(restCompact)) {
      const value = restOriginal.replace(/^[：:]\s*/, '').trim()
      if (value) return { key: alias.key, value }
      continue
    }
    if (/^[（(]/.test(restOriginal) && restOriginal.length <= 20) return { key: alias.key, value: '' }
    // 「图号TC-001」这种字段名后直接跟 ASCII 值的写法；「材 质/规 范」「Process Rev」是字段名装饰，不是值
    if (/^[A-Za-z0-9ΦφØø#.]/.test(restCompact)) {
      const restLower = restCompact.toLowerCase()
      const looksLikeLabel = !/\d/.test(restCompact) && (
        FIELD_WORD_RE.test(restCompact) ||
        LABEL_ALIASES.some((candidate) => candidate.needle === restLower || restLower.startsWith(candidate.needle))
      )
      if (!looksLikeLabel) {
        const value = restOriginal.replace(/^[\s:：、,，]+/, '').trim()
        if (value && value.length <= 80) return { key: alias.key, value }
      }
    }
  }
  return null
}

/** DXF 文本里的格式控制与转义：\P、%%c、%%d、%%p、\U+XXXX、\S 上下偏差、{\f...;}。 */
function decodeDxfString(raw) {
  if (!raw) return ''
  let text = String(raw)
  // 公差堆叠：\S+0.02^-0.01; → [+0.02 / -0.01]
  text = text.replace(/\\S([^;{}]*);/g, (_match, body) => {
    const parts = String(body).split('^')
    if (parts.length === 2) return '[' + parts[0].trim() + ' / ' + parts[1].trim() + ']'
    return String(body).replace(/\^/g, ' ')
  })
  // AutoCAD 的 Unicode 转义（中文图纸常见，源码里是 ASCII 的 \U+56FE）
  text = text.replace(/\\U\+([0-9a-fA-F]{4})/g, (_match, hex) => String.fromCharCode(parseInt(hex, 16)))
  text = text.replace(/\\M\+([0-9a-fA-F]{5})/g, (_match, hex) => String.fromCharCode(parseInt(hex, 16)))
  // %%c 直径、%%d 角度、%%p 正负号、%%% 百分号；%%u/%%o 是下划线/上划线开关
  text = text.replace(/%%([cCdDpPuUoO%])/g, (_match, ch) => {
    const key = String(ch).toLowerCase()
    if (key === 'c') return 'Φ'
    if (key === 'd') return '°'
    if (key === 'p') return '±'
    if (ch === '%') return '%'
    return ''
  })
  // 字体/字高/对齐等格式开关：{\fSimSun|b1|i0|c134|p2;文字}、\H0.7x;、\A1;
  text = text.replace(/\\[A-Za-z][^;{}]*;/g, ' ')
  text = text.replace(/[{}]/g, ' ')
  text = text.replace(/\\P/g, '\n').replace(/\\~/g, ' ').replace(/\\\\/g, '\\')
  // 不同 CAD 对直径符号的写法统一成 Φ，方便按符号检索
  text = text.replace(/∅/g, 'Φ').replace(/Ø/g, 'Φ').replace(/ø/g, 'Φ')
  return text
}

function formatMeasure(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value || '')
  return String(Math.round(number * 1000) / 1000)
}

/** 清洗一条 DXF 文本；measure 是 DIMENSION 的实测值（42 组码），用来替换 <> 占位。 */
function cleanDxfText(raw, measure) {
  let text = decodeDxfString(raw)
  if (measure !== undefined && measure !== null && String(measure) !== '' && text.includes('<>')) {
    text = text.replace(/<>\s*/g, formatMeasure(measure))
  }
  text = text.replace(/\r/g, '\n').replace(/[ \t\u00a0]+/g, ' ')
  text = text.replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n')
  return text.trim()
}

/** 只认纯字段名（允许带括号说明），用于 ATTRIB tag 与标题栏字段名。 */
function labelKeyOf(text) {
  const compact = String(text || '').replace(/\s+/g, '').toLowerCase()
  if (!compact || compact.length > 30) return ''
  for (const alias of LABEL_ALIASES) {
    if (alias.needle && compact === alias.needle) return alias.key
  }
  for (const alias of LABEL_ALIASES) {
    if (alias.needle.length < 2) continue
    if (compact.startsWith(alias.needle) && compact.length <= alias.needle.length + 14) return alias.key
  }
  return ''
}

/** 标题栏/图框类图块：只有这些图块里的版面位置才当作字段布局。 */
function isTitleFrameBlock(block) {
  if (!block) return true
  return /图框|标题|title|frame|border|图纸|titleblock|明细栏|标题栏/i.test(String(block))
}

/**
 * 标题栏字段：优先 ATTRIB 的 tag（已按所属图块映射成字段名）与「字段：值」内联写法；
 * 对静态文字的标题栏，按「值格在字段名右侧同一行」的版面关系找最近的字段名，
 * 并且只在图框类图块内配对，避免把 BOM 表头或零件表文字误当标题字段。
 */
function pickTitleFields(items) {
  const fields = {}
  const assign = (key, value) => {
    const text = String(value || '').replace(/\s+/g, ' ').trim()
    if (!key || !text || text === '-' || text === '—' || text === '/' || text === '／') return
    if (!fields[key]) fields[key] = text
  }
  const isLabel = (item) => item && (Boolean(matchFieldLabel(item.value)) || Boolean(labelKeyOf(item.value)))
  const usable = (item) => {
    if (!item || !item.value || item.value.length > 80 || isLabel(item)) return false
    if (item.tag && item.kind !== 'attrib') return false
    const compact = String(item.value).replace(/\s+/g, '')
    return !FIELD_WORD_RE.test(compact)
  }
  // 第一遍：ATTRIB 的 tag（已按所属图块映射成字段名）+ value 是 CAD 标题栏最可靠的来源
  for (const item of items) {
    if (!item || !item.tag || !item.value) continue
    if (item.kind !== 'attrib') continue
    const key = labelKeyOf(item.tag)
    if (key) assign(key, item.value)
  }
  const labels = []
  for (const item of items) {
    const text = item && item.value
    if (!text) continue
    const hit = matchFieldLabel(text)
    if (hit && hit.value) { assign(hit.key, hit.value); continue }
    if (!hit) continue
    if (item.tag && item.kind !== 'attrib') continue
    if (!isTitleFrameBlock(item.block)) continue
    if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) continue
    labels.push(item)
  }
  // 第二遍：值格找左侧最近的同排字段名，一个值只归属一个字段
  for (const item of items) {
    if (!item || item.kind === 'attrib') continue
    if (!isTitleFrameBlock(item.block)) continue
    if (!usable(item) || !Number.isFinite(item.x) || !Number.isFinite(item.y)) continue
    let best = null
    let bestX = -Infinity
    for (const label of labels) {
      if (label.block !== item.block) continue
      if (label.x >= item.x) continue
      const height = Number(label.h) > 0 && Number(label.h) < 12 ? Number(label.h) : 2
      const tolerance = Math.max(0.6, Math.min(3, height * 0.8))
      if (Math.abs(label.y - item.y) > tolerance) continue
      if (label.x > bestX) { best = label; bestX = label.x }
    }
    if (!best) continue
    const hit = matchFieldLabel(best.value)
    if (!hit || hit.value) continue
    if (fields[hit.key]) continue
    if (item.x - best.x > Math.max(30, (Number(best.h) || 2) * 40)) continue
    assign(hit.key, item.value)
  }
  return fields
}

/** 工序名候选：排除字段名、单位值与纯数字，允许中文工序名或 FQC/CNC 这类英文缩写。 */
function isProcessName(text) {
  const value = String(text || '').replace(/\s+/g, ' ').trim()
  if (!value || value.length > 30) return false
  if (labelKeyOf(value)) return false
  if (/名称|编码|编号|版本|版次|日期|比例|页次|页码|单位|材质|材料|用量|夹具|客户|零件|重量|审核|设计|编制|校对|批准|图号|图幅|规格/.test(value)) return false
  if (/^(?:mm|cm|m|kg|g|pcs|set|min|max|of|a|b|c|n\/a)$/i.test(value)) return false
  if (/^[\d\s.:±+%\-（）()]+$/.test(value)) return false
  return /[\u3400-\u9fff]/.test(value) || /[A-Za-z]{2,}/.test(value)
}

/** 从文字与相邻序号里抽工序步骤：兼容「CNC车削(010)」「滚齿」+「(020)」「下料 → 冲压」。 */
function pickProcessSteps(texts) {
  const steps = []
  const seen = new Set()
  const push = (seq, name) => {
    const label = String(name || '').replace(/\s+/g, ' ').trim()
    if (!isProcessName(label)) return
    if (seen.has(label)) return
    seen.add(label)
    steps.push({ seq: String(seq || steps.length + 1), name: label })
  }
  const list = (texts || []).map((item) => String(item || '').trim()).filter(Boolean)
  for (let index = 0; index < list.length; index += 1) {
    const value = list[index]
    if (/^[（(]\s*\d{2,4}\s*[)）]$/.test(value)) {
      const before = list[index - 1] || ''
      const after = list[index + 1] || ''
      const seq = value.replace(/[^\d]/g, '')
      if (isProcessName(before)) push(seq, before)
      else if (isProcessName(after)) push(seq, after)
      continue
    }
    if (/[→⇒]|->/.test(value)) {
      const parts = value.split(/\s*(?:→|⇒|->|—>)\s*/).map((item) => item.trim()).filter(Boolean)
      if (parts.length >= 2) {
        parts.forEach((part, partIndex) => push(partIndex + 1, part.replace(/[（(]\d{2,4}[)）]/g, '')))
        continue
      }
    }
    let match
    const withSeq = /([^\d\n（）()]{2,24})[（(]\s*(\d{2,4})\s*[)）]/g
    while ((match = withSeq.exec(value))) push(match[2], match[1])
    const opLine = /(?:工序|OP|工序号)\s*[:：]?\s*(\d{1,4})\s*[:：\s]\s*([^\n]{2,40})/gi
    while ((match = opLine.exec(value))) push(match[1], match[2])
  }
  steps.sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0))
  const bySeq = new Map()
  for (const step of steps) {
    if (!bySeq.has(step.seq)) bySeq.set(step.seq, step)
  }
  return Array.from(bySeq.values()).slice(0, 60)
}

/** 用实体构成 + 标题栏 + 文字判断“这是一张什么图”；措辞避免过度断言。 */
function interpretDrawing(meta, texts) {
  const counts = new Map(meta.entities || [])
  const num = (key) => Number(counts.get(key) || 0)
  const geometry = meta.geometry || {}
  const fields = meta.titleFields || {}
  const circles = num('CIRCLE') || (geometry.holes ? geometry.holes.total : 0)
  const arcs = num('ARC')
  const dims = num('DIMENSION') || (geometry.dimensions ? geometry.dimensions.count : 0)
  const inserts = num('INSERT')
  const hatches = num('HATCH')
  const polylines = num('LWPOLYLINE') + num('POLYLINE')
  const lines = num('LINE')
  const splines = num('SPLINE')
  const body = [fields.partName || '', ...(meta.parts || []), ...(meta.blocks || []), ...(texts || []).slice(0, 120)].join(' ')
  const test = (pattern) => new RegExp(pattern, 'i').test(body)

  let kind = '二维工程图'
  const hints = []
  if (test('工序|指导书|工艺卡|process sheet|流程')) {
    kind = '工序/工艺指导书'
    hints.push('文字里出现工序、指导书或流程字样，通常按工序卡使用')
  } else if (inserts >= 8 || test('装配|总装|总图|assembly')) {
    kind = '装配图'
    hints.push('含 ' + inserts + ' 处图块引用，图块通常对应零件或标准件')
  } else if (test('齿轮|齿数|模数|gear') || (splines >= 20 && circles >= 2 && inserts <= 3)) {
    kind = '齿轮类零件图'
    hints.push('文字或曲线特征指向齿轮/齿形零件（齿数、模数、样条齿形）')
  } else if (hatches > 0 && test('展开|折弯|钣金')) {
    kind = '钣金展开图'
    hints.push('含 ' + hatches + ' 处剖面填充，文字里出现展开/折弯字样')
  } else if (geometry.outlines && geometry.outlines.closed > 0 && circles >= 3 && dims < 5 && (texts || []).length < 4) {
    kind = '板件切割图（激光/落料）'
    hints.push('图像只有 ' + geometry.outlines.closed + ' 条闭合轮廓与 ' + circles + ' 个圆，没有尺寸标注，符合切割落料文件特征')
  } else if (dims >= 5 && circles + arcs >= 3) {
    kind = '零件加工图'
    hints.push('有 ' + dims + ' 处尺寸标注、' + (circles + arcs) + ' 个圆或弧（多为孔位与圆角）')
  } else if (lines + polylines > 0 && dims < 3) {
    kind = '示意图/布局图'
    hints.push('以 ' + (lines + polylines) + ' 条轮廓线为主，尺寸标注只有 ' + dims + ' 处')
  } else {
    hints.push('含 ' + (lines + polylines) + ' 条轮廓线、' + dims + ' 处尺寸标注')
  }
  if (geometry.size) hints.push('图形外包尺寸约 ' + geometry.size)
  if (circles >= 3) hints.push('圆形元素 ' + circles + ' 个，可能包含安装孔、过孔或定位孔')
  if (geometry.holes && geometry.holes.groups && geometry.holes.groups.length) {
    hints.push('孔径分布：' + geometry.holes.groups.slice(0, 6).join('、'))
  }
  if (inserts > 0 && inserts < 8) hints.push('引用图块 ' + inserts + ' 处')
  if (geometry.processRoute) hints.push('文字里的工序线索：' + geometry.processRoute)
  return { kind, summary: '这是一张' + kind + '：' + hints.join('；') + '。' }
}

/** 图层是否参与几何外包尺寸统计（标题栏/标注层上的图框线不算零件轮廓）。 */
function isGeometryLayer(layer) {
  return !ANNOTATION_LAYER.test(String(layer || '0'))
}

/**
 * DXF 读取器（流式）：收集 header/图层/图块/ATTRIB/标注/文字与几何统计。
 * 大图纸（上百 MB）只做一次顺序扫描，不把整个文件读成一个字符串。
 */
function extractDxf(file) {
  const head = readHead(file, 23)
  if (head.toString('latin1', 0, 22).startsWith('AutoCAD Binary DXF')) {
    return {
      text: '',
      meta: { format: '二进制 DXF' },
      confidence: 'low',
      note: '二进制 DXF 暂不支持，请在 CAD 里另存为 ASCII DXF 后重新训练',
    }
  }
  // 老版本 AutoCAD/CAXA 导出的中文 DXF 用 ANSI_936（GBK），直接 UTF-8 解会整段乱码
  const encodingInfo = detectDxfEncoding(file)
  const meta = {}
  const layers = new Set()
  const blocks = new Set()
  const entityCounts = new Map()
  const layerEntityCounts = new Map()
  const headerValues = new Map()
  const textItems = []
  const blockTexts = []
  const blockAttDefs = []
  const attribRecords = []
  const insertNames = new Map()
  const circleSizes = []
  const circleCenters = []
  const arcRadii = []
  const dimValues = []
  const bbox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  let outlineClosed = 0
  let outlineOpen = 0
  let slotCount = 0
  let section = ''
  let pendingEntity = ''
  let currentLayer = ''
  let currentBlock = ''
  let blockTags = []
  let headerKey = ''
  let pendingCode = null
  let entity = null
  let polyline = null
  let blockEntity = null
  let currentInsert = null

  const pushText = (raw, kind, extra) => {
    if (textItems.length >= 8000) return
    const value = cleanDxfText(raw)
    if (!value || value.length > 2000) return
    const layer = (extra && extra.layer) || ''
    const tag = (extra && extra.tag) || ''
    const x = Number(extra && extra.x)
    const y = Number(extra && extra.y)
    const h = Number(extra && extra.h)
    const lines = value.split('\n').map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean)
    for (const line of lines) {
      if (textItems.length >= 8000) break
      if (line.length > 600) continue
      textItems.push({ value: line, layer, kind, tag, x: Number.isFinite(x) ? x : undefined, y: Number.isFinite(y) ? y : undefined, h: Number.isFinite(h) ? h : undefined })
    }
  }

  /** 图块定义里的文字也要收：标题栏、工序流程、齿轮参数常以图块 + ATTRIB 保存。 */
  const flushBlockText = () => {
    if (!blockEntity) return
    const item = blockEntity
    blockEntity = null
    // ATTDEF 的 1 是默认值、2 是标签码、3 是字段名（提示）；值不能和字段名拼在一起
    if (item.type === 'ATTDEF') {
      blockAttDefs.push({ block: item.block, tag: item.tag, prompt: item.prompt, value: item.texts.join('') })
      const label = String(item.prompt || item.tag || '').trim()
      if (!label) return
      blockTexts.push({ block: item.block, type: 'ATTDEF', raw: label, tag: item.tag, x: item.xs[0], y: item.ys[0], h: item.h })
      return
    }
    const raw = item.parts.join('') + item.texts.join('')
    if (!raw) return
    blockTexts.push({
      block: item.block,
      type: item.type,
      raw,
      tag: item.tag,
      x: item.xs[0],
      y: item.ys[0],
      h: item.h,
    })
  }

  const updateBbox = (layer, xs, ys) => {
    if (!isGeometryLayer(layer)) return
    const length = Math.min(xs.length, ys.length)
    for (let index = 0; index < length; index += 1) {
      const x = Number(xs[index])
      const y = Number(ys[index])
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      if (x < bbox.minX) bbox.minX = x
      if (x > bbox.maxX) bbox.maxX = x
      if (y < bbox.minY) bbox.minY = y
      if (y > bbox.maxY) bbox.maxY = y
    }
  }

  const finishPolyline = (item) => {
    if (!item) return
    updateBbox(item.layer, item.xs, item.ys)
    if (item.closed) {
      outlineClosed += 1
      const width = Math.abs(item.maxX - item.minX)
      const height = Math.abs(item.maxY - item.minY)
      const long = Math.max(width, height)
      const short = Math.min(width, height)
      if (short > 0 && long / short >= 4 && short <= 60) slotCount += 1
    } else {
      outlineOpen += 1
    }
  }

  const flushEntity = () => {
    if (!entity) return
    const type = entity.type
    const layer = entity.layer || currentLayer
    // 个别 CAD 导出的 OLE/二进制段会让组码错位，出现 "10"/"100" 这类伪实体名，统计时忽略
    if (/^[A-Z][A-Z0-9_]*$/.test(type)) {
      entityCounts.set(type, (entityCounts.get(type) || 0) + 1)
      if (layer) layerEntityCounts.set(layer, (layerEntityCounts.get(layer) || 0) + 1)
    }
    const textExtra = { layer, tag: '', x: entity.xs[0], y: entity.ys[0], h: entity.radius }
    switch (type) {
      case 'TEXT':
        pushText(entity.texts.join(''), 'text', textExtra)
        break
      case 'MTEXT':
        pushText(entity.parts.join('') + entity.texts.join(''), 'mtext', textExtra)
        break
      case 'ATTRIB': {
        const value = cleanDxfText(entity.texts.join(''))
        if (value) {
          attribRecords.push({
            tag: entity.tag,
            value,
            x: entity.xs[0],
            y: entity.ys[0],
            h: entity.radius,
            block: currentInsert ? currentInsert.name : '',
          })
        }
        break
      }
      case 'ATTDEF': {
        const value = cleanDxfText(entity.texts.join(''))
        if (value) attribRecords.push({ tag: entity.tag, value, x: entity.xs[0], y: entity.ys[0], h: entity.radius, block: '' })
        break
      }
      case 'DIMENSION': {
        const raw = entity.parts.join('') + entity.texts.join('')
        const measure = entity.measure !== '' ? Number(entity.measure) : null
        const value = cleanDxfText(raw, Number.isFinite(measure) ? measure : null)
        if (value) {
          const lines = value.split('\n').map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean)
          for (const line of lines) if (line.length <= 200) textItems.push({ value: line, layer, kind: 'dimension', tag: '', x: entity.xs[0], y: entity.ys[0], h: entity.radius })
          if (Number.isFinite(measure)) dimValues.push(Math.round(measure * 1000) / 1000)
        }
        break
      }
      case 'LEADER':
      case 'TOLERANCE':
      case 'MULTILEADER':
      case 'MLEADER':
        pushText(entity.parts.join('') + entity.texts.join(''), 'annotation', { layer })
        break
      case 'CIRCLE': {
        const radius = Number(entity.radius)
        const x = Number(entity.xs[0])
        const y = Number(entity.ys[0])
        if (Number.isFinite(radius) && radius > 0) {
          circleSizes.push(radius * 2)
          if (Number.isFinite(x) && Number.isFinite(y) && circleCenters.length < 4000) circleCenters.push([x, y, radius * 2])
          if (isGeometryLayer(layer) && Number.isFinite(x) && Number.isFinite(y)) updateBbox(layer, [x - radius, x + radius], [y - radius, y + radius])
        }
        break
      }
      case 'ARC': {
        const radius = Number(entity.radius)
        const x = Number(entity.xs[0])
        const y = Number(entity.ys[0])
        if (Number.isFinite(radius) && radius > 0 && arcRadii.length < 4000) arcRadii.push(radius)
        if (Number.isFinite(radius) && Number.isFinite(x) && Number.isFinite(y)) {
          // 圆弧只把起止点与扫过的象限点计入外包尺寸，避免用 center±r 把圆角放大
          const start = Number.isFinite(entity.angle50) ? entity.angle50 : 0
          const end = Number.isFinite(entity.angle51) ? entity.angle51 : 360
          const toRad = (degrees) => (degrees * Math.PI) / 180
          const points = [[x + radius * Math.cos(toRad(start)), y + radius * Math.sin(toRad(start))], [x + radius * Math.cos(toRad(end)), y + radius * Math.sin(toRad(end))]]
          const sweepStart = ((start % 360) + 360) % 360
          let sweepSpan = ((end - start) % 360 + 360) % 360
          if (sweepSpan === 0) sweepSpan = 360
          for (const angle of [0, 90, 180, 270]) {
            const delta = ((angle - sweepStart) % 360 + 360) % 360
            if (delta <= sweepSpan) points.push([x + radius * Math.cos(toRad(angle)), y + radius * Math.sin(toRad(angle))])
          }
          updateBbox(layer, points.map((point) => point[0]), points.map((point) => point[1]))
        }
        break
      }
      case 'LINE':
        updateBbox(layer, entity.xs, entity.ys)
        break
      case 'LWPOLYLINE': {
        updateBbox(layer, entity.xs, entity.ys)
        // 不能用 Math.min(...xs)：十万级顶点的多段线会爆调用栈
        const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
        const length = Math.min(entity.xs.length, entity.ys.length)
        for (let index = 0; index < length; index += 1) {
          const x = Number(entity.xs[index])
          const y = Number(entity.ys[index])
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue
          if (x < bounds.minX) bounds.minX = x
          if (x > bounds.maxX) bounds.maxX = x
          if (y < bounds.minY) bounds.minY = y
          if (y > bounds.maxY) bounds.maxY = y
        }
        const width = Math.abs(bounds.maxX - bounds.minX)
        const height = Math.abs(bounds.maxY - bounds.minY)
        const long = Math.max(width, height)
        const short = Math.min(width, height)
        if (entity.flag & 1) {
          outlineClosed += 1
          if (short > 0 && long / short >= 4 && short <= 60) slotCount += 1
        } else {
          outlineOpen += 1
        }
        break
      }
      case 'POLYLINE':
        polyline = { layer, closed: Boolean(entity.flag & 1), xs: [], ys: [], minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
        break
      case 'VERTEX':
        if (polyline) {
          const x = Number(entity.xs[0])
          const y = Number(entity.ys[0])
          if (Number.isFinite(x) && Number.isFinite(y)) {
            polyline.xs.push(x)
            polyline.ys.push(y)
            if (x < polyline.minX) polyline.minX = x
            if (x > polyline.maxX) polyline.maxX = x
            if (y < polyline.minY) polyline.minY = y
            if (y > polyline.maxY) polyline.maxY = y
          }
        }
        break
      case 'SEQEND':
        if (polyline) {
          finishPolyline(polyline)
          polyline = null
        }
        break
      case 'INSERT':
        if (entity.name2) insertNames.set(entity.name2, (insertNames.get(entity.name2) || 0) + 1)
        if (currentInsert) currentInsert.name = entity.name2
        break
      case 'HATCH':
        break
      default:
        updateBbox(layer, entity.xs, entity.ys)
        break
    }
    entity = null
  }

  const handlePair = (codeValue, value) => {
    const groupCode = String(codeValue || '').trim()
    const valueText = String(value === undefined || value === null ? '' : value)
    if (groupCode === '0') {
      flushEntity()
      flushBlockText()
      const name = valueText.trim()
      if (name === 'SECTION') { section = '?'; pendingEntity = ''; return }
      if (name === 'ENDSEC') { section = ''; pendingEntity = ''; return }
      if (section === 'ENTITIES') {
        if (name === 'INSERT') currentInsert = { name: '', attributes: [] }
        else if (name === 'SEQEND') currentInsert = null
        entity = { type: name, layer: '', texts: [], parts: [], tag: '', measure: '', name2: '', xs: [], ys: [], flag: 0, radius: 0 }
        currentLayer = ''
        return
      }
      if (section === 'BLOCKS') {
        if (name === 'BLOCK') { currentBlock = ''; blockTags = [] }
        pendingEntity = name
        if (['TEXT', 'MTEXT', 'ATTRIB', 'ATTDEF', 'DIMENSION'].includes(name)) {
          blockEntity = { block: currentBlock, type: name, texts: [], parts: [], tag: '', prompt: '', xs: [], ys: [], h: 0, textSeen: false }
        }
        return
      }
      pendingEntity = name
      return
    }
    if (groupCode === '2' && section === '?') {
      section = valueText.trim().toUpperCase()
      return
    }
    if (section === 'HEADER') {
      if (groupCode === '9') {
        headerKey = valueText.trim()
        if (headerKey && !headerValues.has(headerKey)) headerValues.set(headerKey, [])
        return
      }
      if (headerKey) {
        const list = headerValues.get(headerKey)
        if (list && list.length < 6) list.push(valueText.trim())
      }
      return
    }
    if (section === 'TABLES') {
      if (pendingEntity === 'LAYER' && groupCode === '2' && valueText.trim()) layers.add(valueText.trim())
      return
    }
    if (section === 'BLOCKS') {
      if (pendingEntity === 'BLOCK' && groupCode === '2' && !currentBlock) {
        currentBlock = valueText.trim()
        if (currentBlock) blocks.add(currentBlock)
        return
      }
      if (blockEntity) {
        if (groupCode === '1') { blockEntity.texts.push(valueText); blockEntity.textSeen = true; return }
        if (groupCode === '3') {
          if (blockEntity.type === 'ATTDEF') blockEntity.prompt = valueText.trim()
          else blockEntity.parts.push(valueText)
          return
        }
        if (groupCode === '2' && (blockEntity.type === 'ATTRIB' || blockEntity.type === 'ATTDEF') && valueText.trim()) {
          blockEntity.tag = valueText.trim()
          blockTags.push(blockEntity.tag)
          return
        }
        // 文字实体之后是嵌入对象（101 Embedded Object）的坐标，不能覆盖本实体的位置与字高
        if (blockEntity.textSeen) return
        if (groupCode === '10') { const number = Number(valueText); if (Number.isFinite(number)) blockEntity.xs.push(number); return }
        if (groupCode === '20') { const number = Number(valueText); if (Number.isFinite(number)) blockEntity.ys.push(number); return }
        if (groupCode === '40') { const number = Number(valueText); if (Number.isFinite(number)) blockEntity.h = number; return }
      }
      return
    }
    if (section !== 'ENTITIES' || !entity) return
    if (groupCode === '8') { entity.layer = valueText.trim(); return }
    switch (entity.type) {
      case 'TEXT':
      case 'MTEXT':
      case 'ATTRIB':
      case 'ATTDEF':
        if (groupCode === '1') { entity.texts.push(valueText); return }
        if (groupCode === '3') { entity.parts.push(valueText); return }
        if ((entity.type === 'ATTRIB' || entity.type === 'ATTDEF') && groupCode === '2') { entity.tag = valueText.trim(); return }
        return
      case 'DIMENSION':
        if (groupCode === '1') { entity.texts.push(valueText); return }
        if (groupCode === '3') { entity.parts.push(valueText); return }
        if (groupCode === '42') { entity.measure = valueText.trim(); return }
        if (groupCode === '70') { entity.flag = Number(valueText) || 0; return }
        return
      case 'MULTILEADER':
      case 'MLEADER':
        if (groupCode === '1' || groupCode === '304' || groupCode === '2') { entity.texts.push(valueText); return }
        return
      case 'LEADER':
      case 'TOLERANCE':
        if (groupCode === '1') { entity.texts.push(valueText); return }
        return
      case 'INSERT':
        if (groupCode === '2') { entity.name2 = valueText.trim(); return }
        if (groupCode === '10') { const number = Number(valueText); if (Number.isFinite(number)) entity.xs.push(number); return }
        if (groupCode === '20') { const number = Number(valueText); if (Number.isFinite(number)) entity.ys.push(number); return }
        return
      default:
        break
    }
    if (entity.type === 'LWPOLYLINE') {
      if (groupCode === '10') { const number = Number(valueText); if (Number.isFinite(number)) entity.xs.push(number); return }
      if (groupCode === '20') { const number = Number(valueText); if (Number.isFinite(number)) { entity.ys.push(number); if (entity.xs.length > entity.ys.length) entity.xs.pop() } return }
      if (groupCode === '70') { entity.flag = Number(valueText) || 0; return }
      return
    }
    if (groupCode === '10' || groupCode === '11' || groupCode === '12' || groupCode === '13') {
      const number = Number(valueText)
      if (Number.isFinite(number)) entity.xs.push(number)
      return
    }
    if (groupCode === '20' || groupCode === '21' || groupCode === '22' || groupCode === '23') {
      const number = Number(valueText)
      if (Number.isFinite(number)) entity.ys.push(number)
      return
    }
    if (groupCode === '40') {
      const number = Number(valueText)
      if (Number.isFinite(number)) entity.radius = number
      return
    }
    if (groupCode === '70') {
      entity.flag = Number(valueText) || 0
      return
    }
    if (groupCode === '50') {
      const number = Number(valueText)
      if (Number.isFinite(number)) entity.angle50 = number
      return
    }
    if (groupCode === '51') {
      const number = Number(valueText)
      if (Number.isFinite(number)) entity.angle51 = number
      return
    }
  }

  forEachLine(file, (line) => {
    if (pendingCode === null) { pendingCode = line; return }
    const code = pendingCode
    pendingCode = null
    handlePair(code, line)
  }, { encoding: encodingInfo.encoding })
  flushEntity()
  flushBlockText()

  const headerValue = (name) => {
    const list = headerValues.get(name)
    return Array.isArray(list) ? list.join(',') : ''
  }
  const unitsCode = Number(headerValue('$INSUNITS') || 0)
  const measurement = Number(headerValue('$MEASUREMENT') || 0)
  const unitInfo = UNIT_TABLE[unitsCode] || { name: '代码 ' + unitsCode, toMm: null }
  const metricDefault = unitsCode === 0 && measurement === 1
  const unitName = metricDefault ? '毫米（公制默认）' : unitInfo.name
  const toMm = metricDefault ? 1 : unitInfo.toMm
  meta.units = unitName
  meta.encoding = encodingInfo.label
  meta.acadVersion = headerValue('$ACADVER')
  meta.layerCount = layers.size
  meta.layers = Array.from(layers).slice(0, 100)
  meta.blocks = Array.from(blocks).filter(Boolean).slice(0, 80)
  meta.entities = Array.from(entityCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 14)
  meta.layerStats = Array.from(layerEntityCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 18)

  const round1 = (number) => Math.round(number * 10) / 10
  const headerMin = headerValue('$EXTMIN').split(',').map(Number)
  const headerMax = headerValue('$EXTMAX').split(',').map(Number)
  const headerSize = headerMin.length >= 2 && headerMax.length >= 2 && Number.isFinite(headerMin[0]) && Number.isFinite(headerMax[0]) && Number.isFinite(headerMin[1]) && Number.isFinite(headerMax[1])
    ? [Math.abs(headerMax[0] - headerMin[0]), Math.abs(headerMax[1] - headerMin[1])]
    : null
  const hasBbox = Number.isFinite(bbox.minX) && Number.isFinite(bbox.minY) && bbox.maxX > bbox.minX && bbox.maxY > bbox.minY
  const width = hasBbox ? bbox.maxX - bbox.minX : headerSize ? headerSize[0] : 0
  const height = hasBbox ? bbox.maxY - bbox.minY : headerSize ? headerSize[1] : 0
  const sizeText = width > 0 && height > 0
    ? round1(toMm ? width * toMm : width) + ' × ' + round1(toMm ? height * toMm : height) + ' ' + (toMm ? 'mm' : unitName)
    : ''
  if (sizeText) meta.sizeMm = sizeText
  if (hasBbox) meta.extents = [round1(bbox.minX) + ',' + round1(bbox.minY), round1(bbox.maxX) + ',' + round1(bbox.maxY)]
  else if (headerSize) meta.extents = [headerValue('$EXTMIN'), headerValue('$EXTMAX')]

  const diameterMap = new Map()
  for (const diameter of circleSizes) {
    const rounded = Math.round(diameter * 10) / 10
    diameterMap.set(rounded, (diameterMap.get(rounded) || 0) + 1)
  }
  const diameterGroups = Array.from(diameterMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 16)
  if (diameterGroups.length) meta.circleDiameters = diameterGroups
  const holeGroups = diameterGroups.map(([diameter, count]) => 'Φ' + diameter + ' × ' + count)
  const radiusMap = new Map()
  for (const radius of arcRadii) {
    const rounded = Math.round(radius * 100) / 100
    radiusMap.set(rounded, (radiusMap.get(rounded) || 0) + 1)
  }
  const radiusGroups = Array.from(radiusMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10)
  const uniqueDims = Array.from(new Set(dimValues)).slice(0, 200)
  const holeBounds = circleCenters.length
    ? (() => {
        const xs = circleCenters.map((item) => item[0])
        const ys = circleCenters.map((item) => item[1])
        return [round1(Math.min(...xs)), round1(Math.min(...ys)), round1(Math.max(...xs)), round1(Math.max(...ys))]
      })()
    : []

  // ATTDEF 提供「图块内的标签码 → 字段名」，ATTRIB 只带标签码（如 005），按所属 INSERT 的图块还原
  const blockTagLabels = new Map()
  const globalTagLabels = new Map()
  for (const def of blockAttDefs) {
    const tag = String(def.tag || '').trim()
    const label = String(def.prompt || '').trim()
    if (!tag || !label) continue
    if (def.block) {
      if (!blockTagLabels.has(def.block)) blockTagLabels.set(def.block, new Map())
      blockTagLabels.get(def.block).set(tag, label)
    }
    if (!globalTagLabels.has(tag)) globalTagLabels.set(tag, label)
    else if (globalTagLabels.get(tag) !== label) globalTagLabels.set(tag, '')
  }
  const attribItems = attribRecords.map((record) => {
    const perBlock = record.block ? blockTagLabels.get(record.block) : null
    const label = (perBlock && perBlock.get(record.tag)) || globalTagLabels.get(record.tag) || ''
    return {
      value: record.value,
      tag: label || record.tag,
      kind: 'attrib',
      block: record.block,
      x: Number.isFinite(record.x) ? record.x : undefined,
      y: Number.isFinite(record.y) ? record.y : undefined,
      h: Number.isFinite(record.h) ? record.h : undefined,
    }
  })
  const referencedBlocks = new Set(insertNames.keys())
  const ordered = []
  const referenced = blockTexts.filter((item) => item.block && referencedBlocks.has(item.block))
  const unreferenced = blockTexts.filter((item) => !item.block || !referencedBlocks.has(item.block))
  for (const item of referenced.concat(unreferenced)) {
    const value = cleanDxfText(item.raw)
    if (!value) continue
    for (const line of value.split('\n').map((entry) => entry.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
      if (ordered.length >= 4000) break
      if (line.length > 600) continue
      ordered.push({ value: line, kind: 'block', tag: item.tag || '', block: item.block, x: item.x, y: item.y, h: item.h })
    }
  }
  for (const item of attribItems) ordered.push(item)
  for (const item of textItems) ordered.push(item)

  const uniqueTexts = []
  const seenTexts = new Set()
  for (const item of ordered) {
    const key = item.value.toLowerCase()
    if (seenTexts.has(key)) continue
    seenTexts.add(key)
    uniqueTexts.push(item)
  }
  meta.textCount = uniqueTexts.length
  // 标题栏用带坐标的原始顺序（含重复项）配对，去重后的列表只用于检索
  meta.titleFields = pickTitleFields(ordered)
  if (blockTags.length) meta.blockTags = Array.from(new Set(blockTags)).slice(0, 60)
  meta.blockRefs = Array.from(insertNames.entries()).slice(0, 40).map(([name, count]) => name + ' × ' + count)
  const TECH_RE = /技术要求|未注|公差|材料|材质|热处理|表面|粗糙度|环保|RoHS|硬度|折弯|焊接|涂装|阳极|电镀|淬火|调质|倒角|毛刺|清洗|包装|检验|注意|说明|选用|符合|工艺|加工/i
  const NUMBER_RE = /^[ΦφØø]?\s*\d+(?:\.\d+)?(?:\s*(?:±|\+|-)\s*\d+(?:\.\d+)?)?(?:\s*\/\s*[+\-]?\d+(?:\.\d+)?)?(?:\s*mm)?$/i
  const PROCESS_RE = /来料检验|CNC|车削|铣削|滚齿|磨削|热处理|线切割|慢走丝|电火花|冲压|折弯|焊接|组装|装配|清洗|包装|出货|FQC|OQC|IQC|IPQC|检验|下料|钻孔|攻牙|压铆|阳极|电镀|喷涂|淬火|回火|工序/i
  const TECH_SENTENCE_RE = /技术要求|未注|材料选用|材料：|材质|公差|环保|RoHS|硬度|表面处理|粗糙度|工艺要求/i
  const textGroups = { tech: [], process: [], labels: [], numbers: [], other: [] }
  for (const item of uniqueTexts) {
    const value = item.value
    if (NUMBER_RE.test(value)) { if (textGroups.numbers.length < 200) textGroups.numbers.push(value); continue }
    if (labelKeyOf(value)) { if (textGroups.labels.length < 120) textGroups.labels.push(value); continue }
    if (PROCESS_RE.test(value) && value.length <= 30 && !TECH_SENTENCE_RE.test(value)) {
      if (textGroups.process.length < 120) textGroups.process.push(value)
      continue
    }
    if (TECH_RE.test(value)) { if (textGroups.tech.length < 120) textGroups.tech.push(value); continue }
    if (textGroups.other.length < 300) textGroups.other.push(value)
  }
  meta.textGroups = textGroups
  const fieldLabels = Array.from(new Set([
    ...Array.from(globalTagLabels.values()).filter(Boolean),
    ...textGroups.labels,
  ])).slice(0, 80)
  if (fieldLabels.length) meta.fieldLabels = fieldLabels
  const processSteps = pickProcessSteps(uniqueTexts.map((item) => item.value))
  const processRoute = processSteps.map((step) => step.name).join(' → ')
  const geometry = {
    width: round1(width),
    height: round1(height),
    toMm: toMm || null,
    unit: unitName,
    size: sizeText,
    source: hasBbox ? '实体坐标' : headerSize ? 'header 范围' : '未知',
    headerSize: headerSize ? round1(toMm ? headerSize[0] * toMm : headerSize[0]) + ' × ' + round1(toMm ? headerSize[1] * toMm : headerSize[1]) + ' ' + (toMm ? 'mm' : unitName) : '',
    outlines: { closed: outlineClosed, open: outlineOpen, total: outlineClosed + outlineOpen },
    holes: {
      total: circleSizes.length,
      groups: holeGroups.slice(0, 12),
      bounds: holeBounds,
    },
    arcs: { count: arcRadii.length, radii: radiusGroups.map(([radius, count]) => 'R' + radius + ' × ' + count).slice(0, 10) },
    dimensions: { count: dimValues.length, values: uniqueDims, min: uniqueDims.length ? Math.min(...uniqueDims) : null, max: uniqueDims.length ? Math.max(...uniqueDims) : null },
    slots: slotCount,
    processSteps,
    processRoute,
  }
  meta.geometry = geometry
  const interpretationTexts = textGroups.tech.concat(textGroups.process, textGroups.other, Object.values(meta.titleFields))
  meta.interpretation = interpretDrawing(meta, interpretationTexts)

  const text = truncate(uniqueTexts.map((item) => item.value).slice(0, 2500).join('\n'), 220000)
  const replacements = (text.match(/\uFFFD/g) || []).length
  const mojibake = replacements > 8 && replacements / Math.max(1, text.length) > 0.01
  let confidence = meta.textCount >= 20 || meta.titleFields.partNo || meta.titleFields.partName ? 'high' : 'medium'
  let note
  if (mojibake) {
    confidence = 'low'
    note = '文字解码出现大量替换字符：DXF 编码可能不是 UTF-8/GBK，请在 CAD 里另存为新版 DXF（UTF-8）后重新训练；文件名与几何统计仍可用'
  } else if (!meta.textCount) {
    note = '图纸没有可抽取的文字实体（纯图形），已按几何轮廓与孔位生成摘要'
  }
  return { text, meta, confidence, note }
}

/** 把 STEP 坐标与单位换算到毫米，用于包裹尺寸。 */
function stepUnitScale(units) {
  if (units === '英寸') return 25.4
  if (units === '米') return 1000
  if (units === '毫米') return 1
  return 1
}

/** STEP 读取器（流式）：头部元数据、PRODUCT 零件名、实体统计与点云外包尺寸。 */
function extractStep(file) {
  const meta = {}
  const head = readHead(file, 262144).toString('utf8')
  const schema = /FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/.exec(head)
  if (schema) meta.schema = schema[1].replace(/\s*\{[\s\S]*$/, '')
  const fileName = /FILE_NAME\s*\(\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*\(([^)]*)\)\s*,\s*\(([^)]*)\)\s*,\s*'([^']*)'\s*,\s*'([^']*)'/.exec(head)
  if (fileName) {
    meta.fileName = fileName[1]
    meta.timestamp = fileName[2]
    const authors = (fileName[3].match(/'([^']*)'/g) || []).map((item) => item.slice(1, -1)).filter(Boolean)
    if (authors.length) meta.authors = authors.slice(0, 4)
    if (fileName[5]) meta.preprocessor = fileName[5]
    if (fileName[6]) meta.originatingSystem = fileName[6]
  }
  const description = /FILE_DESCRIPTION\s*\(\s*\(([\s\S]{0,400}?)\)\s*,\s*'([^']*)'/.exec(head)
  if (description) {
    const items = (description[1].match(/'([^']*)'/g) || []).map((item) => item.slice(1, -1)).filter(Boolean)
    if (items.length) meta.description = items.join(' ')
  }
  let unit = '未标注'
  if (/CONVERSION_BASED_UNIT\s*\(\s*'INCH'/i.test(head)) unit = '英寸'
  else if (/SI_UNIT\s*\(\s*\.MILLI\.\s*,\s*\.METRE\.\s*\)/i.test(head)) unit = '毫米'
  else if (/SI_UNIT\s*\(\s*\$?\s*,\s*\.METRE\.\s*\)/i.test(head)) unit = '米'
  meta.units = unit

  const products = []
  const genericProduct = /^(?:open cascade|step (?:translator|file)|autocad|solidworks|unknown|none|product\s*\d*)/i
  let productCount = 0
  let productCarry = ''
  const takeProduct = (text) => {
    const names = Array.from(text.matchAll(/'([^']*)'/g)).map((match) => match[1].trim()).filter(Boolean)
    productCount += 1
    const name = (names[1] || names[0] || '').trim()
    if (!name || genericProduct.test(name)) return
    if (products.length < 300 && !products.includes(name)) products.push(name)
  }
  const counts = new Map()
  const bbox = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity }
  let points = 0
  forEachLine(file, (line) => {
    if (!line) return
    const entity = /^#\d+\s*=\s*([A-Z_][A-Z0-9_]*)\s*\(/.exec(line)
    if (entity) counts.set(entity[1], (counts.get(entity[1]) || 0) + 1)
    if (productCarry) {
      const joined = productCarry + ' ' + line.trim()
      const quotes = (joined.match(/'/g) || []).length
      if (quotes >= 4 || joined.includes(');') || joined.length > 800) {
        takeProduct(joined)
        productCarry = ''
      } else {
        productCarry = joined
      }
    } else if (line.includes('PRODUCT(')) {
      const quotes = (line.match(/'/g) || []).length
      if (quotes >= 4 || line.includes(');')) takeProduct(line)
      else productCarry = line.trim()
    }
    // 单位可能在 DATA 段后部声明，头部探测不到时在流式扫描里补齐
    if (line.includes('SI_UNIT') || line.includes('CONVERSION_BASED_UNIT')) {
      if (/CONVERSION_BASED_UNIT\s*\(\s*'INCH'/i.test(line)) unit = '英寸'
      else if (/SI_UNIT\s*\(\s*\.MILLI\.\s*,\s*\.METRE\./i.test(line)) unit = '毫米'
      else if (/SI_UNIT\s*\(\s*\$?\s*,\s*\.METRE\./i.test(line)) unit = '米'
    }
    if (line.includes('CARTESIAN_POINT') && points < 2000000) {
      const point = /CARTESIAN_POINT\s*\(\s*(?:'[^']*')?\s*,\s*\(\s*([-+\d.eE]+)\s*,\s*([-+\d.eE]+)\s*,\s*([-+\d.eE]+)/.exec(line)
      if (point) {
        points += 1
        const x = Number(point[1])
        const y = Number(point[2])
        const z = Number(point[3])
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
          if (x < bbox.minX) bbox.minX = x
          if (x > bbox.maxX) bbox.maxX = x
          if (y < bbox.minY) bbox.minY = y
          if (y > bbox.maxY) bbox.maxY = y
          if (z < bbox.minZ) bbox.minZ = z
          if (z > bbox.maxZ) bbox.maxZ = z
        }
      }
    }
  })
  meta.units = unit
  if (products.length) meta.parts = products.slice(0, 200)
  if (productCount) meta.productCount = productCount
  meta.entities = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12)
  const solids = (counts.get('MANIFOLD_SOLID_BREP') || 0) + (counts.get('BREP_WITH_VOIDS') || 0) +
    (counts.get('SHELL_BASED_SURFACE_MODEL') || 0) + (counts.get('FACETED_BREP') || 0)
  meta.bodies = solids
  meta.isAssembly = productCount > 1 ? '是' : '否'
  if (meta.isAssembly === '是') meta.bboxNote = '点云外包尺寸未叠加装配变换，仅作量级参考'
  const scale = stepUnitScale(unit)
  if (Number.isFinite(bbox.minX) && bbox.maxX > bbox.minX) {
    const round1 = (number) => Math.round(number * 10) / 10
    const width = (bbox.maxX - bbox.minX) * scale
    const height = (bbox.maxY - bbox.minY) * scale
    const depth = (bbox.maxZ - bbox.minZ) * scale
    meta.bbox = [round1(width), round1(height), round1(depth)]
    const sizeUnit = unit === '未标注' ? '（文件单位）' : ' mm'
    meta.sizeMm = round1(width) + ' × ' + round1(height) + ' × ' + round1(depth) + sizeUnit
  }
  return { text: '', meta, confidence: 'high' }
}

/** IGES 读取器（流式）：只统计全局段与 D/P 记录，不解析曲面几何。 */
function extractIges(file) {
  const meta = {}
  const head = readHead(file, 16384).toString('latin1')
  const globalLines = []
  for (const line of head.split(/\r\n?|\n/)) {
    if (!line.trim()) continue
    const section = line.slice(72, 73)
    if (section === 'G') globalLines.push(line.slice(0, 72))
    else if (section === 'D' || section === 'P' || section === 'T') break
  }
  const fields = globalLines.join('').split(',').map((item) => item.trim())
  if (fields.length > 1) meta.version = fields[1]
  const unitFlag = Number(fields[14])
  meta.units = unitFlag === 1 ? '英寸' : unitFlag === 2 ? '毫米' : unitFlag === 4 ? '米' : '未标注'
  if (fields[6]) meta.author = fields[6].replace(/'/g, '')
  if (fields[7]) meta.organization = fields[7].replace(/'/g, '')
  if (fields[21]) meta.created = fields[21].replace(/'/g, '')
  let entityCount = 0
  let parameterRecords = 0
  forEachLine(file, (line) => {
    const section = line.slice(72, 73)
    if (section === 'D') entityCount += 1
    else if (section === 'P') parameterRecords += 1
  })
  meta.entityCount = entityCount
  meta.parameterRecords = parameterRecords
  return { text: '', meta, confidence: 'medium' }
}

/** STL 读取器：三角面片数与外包尺寸；大文件只读文件头，不把网格全读进内存。 */
function extractStl(file) {
  const meta = {}
  const stat = fs.statSync(file)
  const head = readHead(file, 4096)
  const isAscii = /^\s*solid/i.test(head.toString('latin1', 0, 5)) && /facet\s+normal/i.test(head.toString('latin1'))
  const round1 = (number) => Math.round(number * 10) / 10
  const finish = (minX, minY, minZ, maxX, maxY, maxZ) => {
    if (!Number.isFinite(minX) || maxX <= minX) return
    const width = round1(maxX - minX)
    const height = round1(maxY - minY)
    const depth = round1(maxZ - minZ)
    meta.bbox = [width, height, depth]
    meta.sizeMm = width + ' × ' + height + ' × ' + depth + ' mm（网格单位）'
  }
  if (isAscii) {
    meta.format = 'ASCII'
    let triangles = 0
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    forEachLine(file, (line) => {
      if (line.includes('facet normal')) triangles += 1
      const vertex = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/.exec(line)
      if (!vertex) return
      const x = Number(vertex[1]), y = Number(vertex[2]), z = Number(vertex[3])
      if (!Number.isFinite(x)) return
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
    })
    meta.triangles = triangles
    finish(minX, minY, minZ, maxX, maxY, maxZ)
    return { text: '', meta, confidence: 'medium' }
  }
  meta.format = '二进制'
  meta.triangles = head.length >= 84 ? head.readUInt32LE(80) : 0
  if (stat.size <= 64 * 1024 * 1024 && meta.triangles > 0) {
    const buffer = fs.readFileSync(file)
    const available = Math.min(meta.triangles, Math.floor((buffer.length - 84) / 50))
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (let index = 0; index < available; index += 1) {
      const offset = 84 + index * 50
      for (let vertex = 0; vertex < 3; vertex += 1) {
        const base = offset + 12 + vertex * 12
        const x = buffer.readFloatLE(base)
        const y = buffer.readFloatLE(base + 4)
        const z = buffer.readFloatLE(base + 8)
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (z < minZ) minZ = z
        if (z > maxZ) maxZ = z
      }
    }
    finish(minX, minY, minZ, maxX, maxY, maxZ)
  }
  return { text: '', meta, confidence: 'medium' }
}

function extractSvg(file) {
  const text = readText(file)
  const meta = {}
  const svgTag = /<svg[^>]*>/i.exec(text)
  if (svgTag) {
    const width = /width="([^"]+)"/.exec(svgTag[0])
    const height = /height="([^"]+)"/.exec(svgTag[0])
    const viewBox = /viewBox="([^"]+)"/.exec(svgTag[0])
    if (width && height) meta.size = width[1] + ' × ' + height[1]
    if (viewBox) meta.viewBox = viewBox[1]
  }
  const texts = []
  const textPattern = /<(?:text|tspan|title|desc)[^>]*>([\s\S]*?)<\/(?:text|tspan|title|desc)>/gi
  let match
  while ((match = textPattern.exec(text))) {
    const value = decodeEntities(match[1].replace(/<[^>]+>/g, ' ')).trim()
    if (value) texts.push(value)
  }
  const label = (text.match(/\bdata-label="([^"]+)"/g) || []).map((item) => item.slice(12, -1))
  meta.textCount = texts.length
  const body = Array.from(new Set(texts.concat(label))).slice(0, 400).join('\n')
  return { text: body, meta, confidence: texts.length ? 'medium' : 'low' }
}

function extractDwg(file) {
  const head = readHead(file, 8)
  const magic = head.toString('latin1', 0, 6)
  const releases = {
    AC1032: 'AutoCAD 2018+', AC1027: 'AutoCAD 2013', AC1024: 'AutoCAD 2010',
    AC1021: 'AutoCAD 2007', AC1018: 'AutoCAD 2004', AC1015: 'AutoCAD 2000',
    AC1014: 'AutoCAD R14', AC1012: 'AutoCAD R13', AC1010: 'AutoCAD R11/R12', AC1009: 'AutoCAD R10',
  }
  const stat = fs.statSync(file)
  return {
    text: '',
    meta: {
      format: magic.trim() || '未知',
      release: releases[magic] || '未知版本',
      bytes: stat.size,
      bytesText: Math.round(stat.size / 1024) + ' KB',
    },
    confidence: 'low',
    note: 'DWG 是闭源二进制格式，正文与几何不解析；已索引文件名/版本，并尽量关联同名的 DXF/PDF',
  }
}

function parseDelimitedRows(text, delimiter) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const source = String(text || '').replace(/\r\n?/g, '\n')
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { cell += '"'; index += 1 }
      else if (char === '"') quoted = false
      else cell += char
      continue
    }
    if (char === '"') { quoted = true; continue }
    if (char === delimiter) { row.push(cell.trim()); cell = ''; continue }
    if (char === '\n') {
      row.push(cell.trim())
      if (row.some((item) => item)) rows.push(row)
      row = []
      cell = ''
      continue
    }
    cell += char
  }
  row.push(cell.trim())
  if (row.some((item) => item)) rows.push(row)
  return rows
}

function extractPlain(file, ext) {
  const text = readText(file)
  if (ext === 'csv' || ext === 'tsv') {
    const rows = parseDelimitedRows(text, ext === 'tsv' ? '\t' : ',')
    return { text: normalizeSpace(text), meta: { rows: rows.slice(0, 2000) }, confidence: 'high' }
  }
  if (ext === 'html' || ext === 'htm') {
    const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text)
    const body = text
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
      .replace(/<br[^>]*>/gi, '\n')
    return { text: truncate(normalizeSpace(stripTags(body)), 300000), meta: { title: title ? stripTags(title[1]).trim() : undefined }, confidence: 'high' }
  }
  if (ext === 'json') {
    try {
      const parsed = JSON.parse(text)
      return { text: truncate(flattenJson(parsed), 300000), meta: { kind: Array.isArray(parsed) ? '数组' : '对象' }, confidence: 'high' }
    } catch {
      return { text: truncate(text, 300000), meta: {}, confidence: 'medium' }
    }
  }
  return { text: truncate(normalizeSpace(text), 400000), meta: {}, confidence: 'high' }
}

function flattenJson(value, depth = 0) {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'object') return String(value)
  if (depth > 6) return JSON.stringify(value)
  if (Array.isArray(value)) return value.slice(0, 400).map((item) => flattenJson(item, depth + 1)).join('\n')
  return Object.entries(value).slice(0, 400).map(([key, item]) => key + ': ' + flattenJson(item, depth + 1)).join('\n')
}

/** 图片只读文件头拿尺寸：不做 OCR，图片里的文字不会被索引（诚实边界）。 */
function imageSize(head, ext) {
  try {
    if (ext === 'png' && head.length > 24 && head.toString('ascii', 12, 16) === 'IHDR') {
      return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) }
    }
    if (ext === 'gif' && head.length > 10) {
      return { width: head.readUInt16LE(6), height: head.readUInt16LE(8) }
    }
    if (ext === 'bmp' && head.length > 26) {
      return { width: Math.abs(head.readInt32LE(18)), height: Math.abs(head.readInt32LE(22)) }
    }
    if ((ext === 'jpg' || ext === 'jpeg') && head.length > 4) {
      let offset = 2
      while (offset + 9 < head.length) {
        if (head[offset] !== 0xff) { offset += 1; continue }
        const marker = head[offset + 1]
        const length = head.readUInt16BE(offset + 2)
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: head.readUInt16BE(offset + 5), width: head.readUInt16BE(offset + 7) }
        }
        offset += 2 + length
      }
    }
  } catch {
    // 头部不完整就当作未知。
  }
  return null
}

function extractImage(absPath, ext) {
  const stat = fs.statSync(absPath)
  const meta = { format: IMAGE_FORMATS[ext] || ext.toUpperCase(), bytes: stat.size }
  let head = Buffer.alloc(0)
  try {
    const fd = fs.openSync(absPath, 'r')
    try {
      const buffer = Buffer.alloc(65536)
      const read = fs.readSync(fd, buffer, 0, buffer.length, 0)
      head = buffer.subarray(0, read)
    } finally { fs.closeSync(fd) }
  } catch { head = Buffer.alloc(0) }
  const size = imageSize(head, ext)
  if (size && size.width && size.height) {
    meta.width = size.width
    meta.height = size.height
    meta.dimensions = size.width + ' × ' + size.height + ' px'
  }
  return {
    text: '',
    meta,
    confidence: 'medium',
    note: '',
  }
}

function extractFile(absPath, ext) {
  if (engineeringModule && (PCB_FORMATS[ext] || PROGRAM_FORMATS[ext])) {
    const engineering = engineeringModule.extract(absPath, ext)
    if (engineering) return engineering
  }
  if (IMAGE_FORMATS[ext]) return extractImage(absPath, ext)
  if (DOC_FORMATS[ext]) {
    if (ext === 'docx') return extractDocx(absPath)
    if (ext === 'xlsx') return extractXlsx(absPath)
    if (ext === 'pdf') return extractPdf(absPath)
    return extractPlain(absPath, ext)
  }
  if (DRAWING_FORMATS[ext]) {
    if (ext === 'dxf') return extractDxf(absPath)
    if (ext === 'step' || ext === 'stp') return extractStep(absPath)
    if (ext === 'iges' || ext === 'igs') return extractIges(absPath)
    if (ext === 'stl') return extractStl(absPath)
    if (ext === 'svg') return extractSvg(absPath)
    if (ext === 'dwg') return extractDwg(absPath)
  }
  return { text: '', meta: {}, confidence: 'low', note: '未支持的扩展名' }
}

function splitParagraphs(text) {
  return String(text)
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function windowText(text, size, overlap) {
  const chunks = []
  let start = 0
  while (start < text.length) {
    const end = Math.min(text.length, start + size)
    chunks.push(text.slice(start, end))
    if (end >= text.length) break
    start = Math.max(end - overlap, start + 1)
  }
  return chunks
}

function chunkText(text, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  const paragraphs = splitParagraphs(text)
  const chunks = []
  let buffer = ''
  const flush = () => {
    if (buffer.trim()) chunks.push(buffer.trim())
    buffer = ''
  }
  for (const paragraph of paragraphs) {
    if (paragraph.length > size * 1.4) {
      flush()
      for (const piece of windowText(paragraph, size, overlap)) {
        if (piece.trim()) chunks.push(piece.trim())
      }
      continue
    }
    if ((buffer + '\n\n' + paragraph).length > size) flush()
    buffer = buffer ? buffer + '\n\n' + paragraph : paragraph
  }
  flush()
  return chunks.length ? chunks : (text.trim() ? [text.trim().slice(0, size)] : [])
}

const ENTITY_LABELS = {
  LINE: '直线', CIRCLE: '圆', ARC: '圆弧', LWPOLYLINE: '多段线', POLYLINE: '多段线',
  TEXT: '文字', MTEXT: '多行文字', DIMENSION: '尺寸标注', INSERT: '图块引用', HATCH: '填充',
  LEADER: '引线', POINT: '点', SPLINE: '样条', ELLIPSE: '椭圆', SOLID: '实体填充',
  ADVANCED_FACE: '曲面片', MANIFOLD_SOLID_BREP: '实体', CARTESIAN_POINT: '点',
  CIRCLE_STEP: '圆', CYLINDRICAL_SURFACE: '圆柱面', PLANE: '平面',
}

function labelOf(key) {
  const label = ENTITY_LABELS[key]
  return label ? label + '(' + key + ')' : key
}

/** 结构化识别结果 → 独立可检索分段（产品/零件/材料/图号/尺寸）。 */
function recognitionChunks(doc) {
  const recognition = doc.meta && doc.meta.recognition
  if (!recognition) return []
  if (isPcbExt(doc.ext)) return []
  if (recognition.isManufacturing === false) return []
  // 只给图纸/图片/PDF 生成产品识别分段；普通文档（README/HTML/JSON）可能被文件名误识别，不进入检索
  const visualDoc = doc.kind === 'drawing' || doc.kind === 'image' || doc.ext === 'pdf'
  if (!visualDoc) return []
  // 图片只有在识别出具体产品名时才生成产品分段；截图/PPT 素材的 image10、thumbnail 不算
  if (doc.kind === 'image') {
    const genericImageName = /^(?:image|img|photo|picture|pic|screenshot|thumbnail|scan|logo|icon|background|bg|slide|cover|截图|图片|照片)[-_]?\d*$/i
    const namedProduct = recognition.product && !genericImageName.test(String(recognition.product).trim())
    // 产品名必须来自图纸文字/标题栏，而不是截图文件名；否则界面截图会被当成零件条目
    const sourceOk = (recognition.sources || []).some((source) => ['titleFields', 'text-title', 'text-code', 'pdf-title', 'meta.title', 'ocr'].includes(source))
    if (!namedProduct || !sourceOk || recognition.confidence !== 'high') return []
  }
  const hasMeaning = Boolean(recognition.product || recognition.drawingNo || recognition.size) ||
    (Array.isArray(recognition.parts) && recognition.parts.length > 0) ||
    (Array.isArray(recognition.materials) && recognition.materials.length > 0) ||
    (Array.isArray(recognition.dimensions) && recognition.dimensions.length > 0)
  // 普通文档识别不出产品/零件/尺寸时不生成空分段，避免污染检索
  if (!hasMeaning) return []
  const lines = ['## 产品与零件识别']
  if (recognition.product) lines.push('- 产品/图名：' + recognition.product)
  if (recognition.drawingNo) lines.push('- 图号/料号：' + recognition.drawingNo)
  if (recognition.materials && recognition.materials.length) lines.push('- 材料：' + recognition.materials.join('、'))
  if (recognition.parts && recognition.parts.length) lines.push('- 零件/部件：' + recognition.parts.slice(0, 30).join('、'))
  if (recognition.size) lines.push('- 外形尺寸：' + recognition.size)
  if (recognition.dimensions && recognition.dimensions.length) lines.push('- 关键尺寸：' + recognition.dimensions.slice(0, 40).join('、'))
  lines.push('- 识别置信度：' + (recognition.confidence === 'high' ? '高' : recognition.confidence === 'medium' ? '中' : '低') + (recognition.sources && recognition.sources.length ? '（来源：' + recognition.sources.join('、') + '）' : ''))
  const chunks = [{ title: doc.name + ' · 产品与零件', text: lines.join('\n'), part: 'product' }]
  if (recognition.dimensions && recognition.dimensions.length) {
    chunks.push({
      title: doc.name + ' · 识别尺寸',
      text: ['## 识别尺寸与公差', '- 文件：' + doc.rel, ...recognition.dimensions.slice(0, 40).map((item) => '- ' + item)].join('\n'),
      part: 'dimension',
    })
  }
  return chunks
}

const FIELD_LABELS = {
  partNo: '图号/料号',
  partName: '零件名称',
  material: '材料/规格',
  scale: '比例',
  sheet: '图幅/页次',
  weight: '重量',
  designer: '编制/设计',
  checker: '审核/批准',
  date: '日期',
  version: '版本',
  company: '公司',
  process: '工序名',
}

const FEATURE_LABELS = {
  hole: '孔',
  pocket: '口袋/槽',
  step: '台阶',
  passage: '通道',
  chamfer: '倒角',
  fillet: '圆角',
}

/** 把加工特征计数拼成一行可读文本 */
function featureSummaryText(counts) {
  if (!counts || typeof counts !== 'object') return ''
  return Object.entries(counts)
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => (FEATURE_LABELS[key] || key) + ' ' + count + ' 个')
    .join('、')
}

/** 三维模型在没有 AI 结果时的确定性说明：是什么模型、有哪些零件与特征 */
function modelInterpretationOf(doc) {
  const meta = (doc && doc.meta) || {}
  const ext = String((doc && doc.ext) || '').toLowerCase()
  const parts = Array.isArray(meta.parts) ? meta.parts.filter(Boolean) : []
  const geometry = meta.modelGeometry
  const isAssembly = meta.isAssembly === '是' || Boolean(geometry && Number(geometry.solidCount) > 1)
  let kind = '三维零件模型'
  if (ext === 'stl') kind = '三维网格模型'
  else if (ext === 'iges' || ext === 'igs') kind = isAssembly ? '三维曲面装配模型' : '三维曲面模型'
  else if (isAssembly) kind = '三维装配模型'
  const lines = []
  if (parts.length) lines.push('零件/产品：' + parts.slice(0, 10).join('、') + (parts.length > 10 ? ' 等 ' + parts.length + ' 个' : ''))
  if (meta.sizeMm) lines.push('外形尺寸：' + meta.sizeMm)
  if (geometry) {
    const featureText = featureSummaryText(geometry.featureCounts)
    lines.push(featureText ? '识别到加工特征：' + featureText : '未识别到规则加工特征')
    if (geometry.solidCount !== undefined) {
      lines.push('拓扑：实体 ' + geometry.solidCount + ' / 壳 ' + geometry.shellCount + ' / 面 ' + geometry.faceCount)
    }
  }
  if (!lines.length) lines.push('文件名线索：' + (doc && doc.name ? doc.name : ''))
  return { kind, summary: lines.join('；'), source: 'model' }
}

/** 读取数据集的分段参数，限制在界面允许的范围里，非法值回退默认 */
function chunkBoundsOf(options) {
  const source = options && typeof options === 'object' ? options : {}
  const rawSize = Number(source.chunkSize)
  const rawOverlap = Number(source.overlap)
  const size = Number.isFinite(rawSize) && rawSize >= 200 ? Math.min(2400, Math.round(rawSize)) : CHUNK_SIZE
  const overlap = Number.isFinite(rawOverlap) && rawOverlap >= 0 ? Math.min(600, Math.round(rawOverlap)) : CHUNK_OVERLAP
  return { size, overlap }
}

/** 附加 AI 分析生成的分段；没有 AI 结果时返回空数组 */
function aiChunkList(doc) {
  if (!aiModule || typeof aiModule.aiChunks !== 'function') return []
  try { return aiModule.aiChunks(doc) } catch { return [] }
}

/** 把图纸元数据按“可检索的分段”拆开：概况 / 标题栏 / 几何 / 孔位 / 尺寸 / 图层 / 工艺 / 技术要求 / 文字。 */
function buildDrawingChunks(doc, options = {}) {
  const meta = doc.meta || {}
  const fields = meta.titleFields || {}
  const geometry = meta.geometry || {}
  const groups = meta.textGroups || {}
  const chunks = []
  const format = formatLabelOf(doc.ext)
  const push = (suffix, lines, part) => {
    const text = lines.filter((line) => line !== undefined && line !== null && String(line).trim()).join('\n')
    if (text.trim()) chunks.push({ title: doc.name + ' · ' + suffix, text, part })
  }

  const overview = ['## 图纸概况', '- 文件：' + doc.rel, '- 格式：' + format]
  const recognition = meta.recognition || null
  if (recognition && recognition.product) overview.push('- 产品：' + recognition.product)
  if (fields.partName) overview.push('- 零件/图名：' + fields.partName)
  if (recognition && recognition.parts && recognition.parts.length) overview.push('- 零件/部件：' + recognition.parts.slice(0, 12).join('、') + (recognition.parts.length > 12 ? ' 等 ' + recognition.parts.length + ' 个' : ''))
  if (recognition && recognition.dimensions && recognition.dimensions.length) overview.push('- 关键尺寸：' + recognition.dimensions.slice(0, 10).join('、') + (recognition.dimensions.length > 10 ? ' …' : ''))
  if (recognition && recognition.drawingNo) overview.push('- 图号/料号：' + recognition.drawingNo)
  if ((!recognition || !recognition.product) && !fields.partName) {
    const nameHint = doc.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
    if (nameHint) overview.push('- 文件名线索：' + nameHint)
  }
  if (fields.partNo) overview.push('- 图号/料号：' + fields.partNo)
  if (fields.material) overview.push('- 材料/规格：' + fields.material)
  if (fields.scale) overview.push('- 比例：' + fields.scale)
  if (meta.units) overview.push('- 单位：' + meta.units)
  if (meta.size) overview.push('- 图幅：' + meta.size)
  if (meta.viewBox) overview.push('- viewBox：' + meta.viewBox)
  if (meta.schema) overview.push('- Schema：' + meta.schema)
  if (meta.release) overview.push('- 版本：' + meta.release)
  if (meta.format && !meta.schema && !meta.release) overview.push('- 格式：' + meta.format)
  if (meta.pages) overview.push('- 页数：' + meta.pages)
  if (meta.sizeMm) overview.push('- 外包尺寸：' + meta.sizeMm)
  if (meta.parts && meta.parts.length) overview.push('- 零件/产品名：' + meta.parts.slice(0, 20).join('、') + (meta.parts.length > 20 ? ' 等 ' + meta.parts.length + ' 个' : ''))
  if (meta.bodies) overview.push('- 实体数：' + meta.bodies)
  if (meta.triangles) overview.push('- 三角面片：' + meta.triangles)
  if (meta.isAssembly) overview.push('- 是否装配：' + meta.isAssembly + (meta.productCount ? '（PRODUCT 记录 ' + meta.productCount + ' 条）' : ''))
  if (meta.layerCount) overview.push('- 图层数：' + meta.layerCount)
  if (meta.textCount) overview.push('- 文字实体：' + meta.textCount)
  if (meta.authors && meta.authors.length) overview.push('- 作者：' + meta.authors.join('、'))
  if (meta.preprocessor) overview.push('- 导出工具：' + meta.preprocessor)
  if (meta.description) overview.push('- 说明：' + meta.description)
  if (meta.title) overview.push('- 标题：' + meta.title)
  if (meta.modelGeometry) {
    const featureText = featureSummaryText(meta.modelGeometry.featureCounts)
    if (featureText) overview.push('- 加工特征：' + featureText)
  }
  push('图纸概况', overview, 'overview')

  if (doc.ext === 'dxf') {
    const fieldLines = []
    for (const [key, label] of Object.entries(FIELD_LABELS)) {
      if (fields[key]) fieldLines.push('- ' + label + '：' + fields[key])
    }
    if (meta.fieldLabels && meta.fieldLabels.length) fieldLines.push('- 标题栏字段名：' + meta.fieldLabels.join('、'))
    if (meta.blockRefs && meta.blockRefs.length) fieldLines.push('- 图块引用：' + meta.blockRefs.slice(0, 30).join('、'))
    push('标题栏', ['## 标题栏与图纸字段', ...(fieldLines.length ? fieldLines : ['没有识别到标题栏字段；标题栏文字如果存在，会出现在后面的图纸文字分段里。'])], 'title')
    for (const chunk of recognitionChunks(doc)) chunks.push(chunk)

    const geometryLines = ['## 几何轮廓']
    if (geometry.size) geometryLines.push('- 图形外包尺寸：' + geometry.size + (geometry.source ? '（' + geometry.source + '）' : ''))
    if (geometry.headerSize && geometry.headerSize !== geometry.size) geometryLines.push('- 图纸范围（header）：' + geometry.headerSize)
    if (geometry.outlines) {
      geometryLines.push('- 闭合轮廓：' + geometry.outlines.closed + ' 条；未闭合多段线：' + geometry.outlines.open + ' 条')
      if (geometry.outlines.open > geometry.outlines.closed * 3) geometryLines.push('  - 未闭合多段线多，多为齿形/辅助线；用于切割前需要在 CAD 里核对轮廓闭合')
    }
    if (geometry.slots) geometryLines.push('- 疑似长圆孔/槽形轮廓：' + geometry.slots + ' 个（长宽比 ≥ 4）')
    if (geometry.arcs && geometry.arcs.count) geometryLines.push('- 圆弧：' + geometry.arcs.count + ' 个；圆角/半径分布：' + (geometry.arcs.radii || []).join('、'))
    if (meta.layerStats && meta.layerStats.length) geometryLines.push('- 主要图层：' + meta.layerStats.slice(0, 8).map(([name, count]) => name + ' ' + count).join('、'))
    push('几何轮廓', geometryLines, 'geometry')

    const holeLines = ['## 孔位与圆特征']
    if (geometry.holes && geometry.holes.total) {
      holeLines.push('- 圆/孔总数：' + geometry.holes.total)
      if (geometry.holes.groups && geometry.holes.groups.length) holeLines.push('- 按直径分组：' + geometry.holes.groups.join('、'))
      if (geometry.holes.bounds && geometry.holes.bounds.length === 4) holeLines.push('- 孔位分布范围：X ' + geometry.holes.bounds[0] + ' ~ ' + geometry.holes.bounds[2] + '，Y ' + geometry.holes.bounds[1] + ' ~ ' + geometry.holes.bounds[3])
      holeLines.push('- 说明：孔径由 CIRCLE 半径推算；孔位坐标需在 CAD 中复核')
    } else {
      holeLines.push('- 没有解析到圆/孔实体。')
    }
    push('孔位与圆特征', holeLines, 'holes')

    const dimLines = ['## 尺寸与公差']
    if (geometry.dimensions && geometry.dimensions.count) {
      dimLines.push('- 尺寸标注数量：' + geometry.dimensions.count)
      if (geometry.dimensions.values && geometry.dimensions.values.length) {
        dimLines.push('- 标注实测值（按出现顺序）：' + geometry.dimensions.values.slice(0, 120).join('、'))
      }
      if (geometry.dimensions.min !== null && geometry.dimensions.max !== null) dimLines.push('- 数值范围：' + geometry.dimensions.min + ' ~ ' + geometry.dimensions.max)
    } else {
      dimLines.push('- 没有解析到尺寸标注。')
    }
    if (groups.tech && groups.tech.some((item) => /±|公差|HRC|Ra|GB\/T|未注/.test(item))) {
      dimLines.push('- 公差/技术要求原文：' + groups.tech.filter((item) => /±|公差|HRC|Ra|GB\/T|未注/.test(item)).slice(0, 30).join('；'))
    }
    push('尺寸与公差', dimLines, 'dimension')
  }

  if (['step', 'stp'].includes(doc.ext)) {
    const modelLines = ['## 三维模型结构']
    if (meta.schema) modelLines.push('- Schema：' + meta.schema)
    if (meta.units) modelLines.push('- 单位：' + meta.units)
    if (meta.sizeMm) modelLines.push('- 模型外包尺寸：' + meta.sizeMm + (meta.bboxNote ? '（' + meta.bboxNote + '）' : ''))
    if (meta.bodies) modelLines.push('- 实体数：' + meta.bodies)
    if (meta.parts && meta.parts.length) modelLines.push('- 零件数：' + meta.parts.length + (meta.isAssembly === '是' ? '（装配体）' : '（单件或未标注）'))
    if (meta.preprocessor) modelLines.push('- 导出工具：' + meta.preprocessor)
    if (meta.entities && meta.entities.length) modelLines.push('', '实体类型统计：' + meta.entities.slice(0, 10).map(([key, count]) => key + ' ' + count).join('、'))
    push('模型结构', modelLines, 'model')
    if (meta.parts && meta.parts.length > 1) {
      push('零件清单', ['## 零件清单（来自 PRODUCT）', ...meta.parts.slice(0, 200).map((item, index) => (index + 1) + '. ' + item)], 'parts')
    }
  }
  if (['iges', 'igs'].includes(doc.ext)) {
    push('曲面模型概况', [
      '## IGES 曲面模型',
      meta.version ? '- 版本：' + meta.version : '',
      meta.units ? '- 单位：' + meta.units : '',
      meta.entityCount !== undefined ? '- 实体记录（D 段）：' + meta.entityCount : '',
      meta.parameterRecords !== undefined ? '- 参数记录（P 段）：' + meta.parameterRecords : '',
      meta.author ? '- 作者：' + meta.author : '',
      meta.organization ? '- 单位：' + meta.organization : '',
    ], 'model')
  }
  if (doc.ext === 'stl') {
    push('网格模型概况', [
      '## STL 网格模型',
      meta.format ? '- 格式：' + meta.format : '',
      meta.triangles !== undefined ? '- 三角面片：' + meta.triangles : '',
      meta.sizeMm ? '- 外包尺寸：' + meta.sizeMm : '',
    ], 'model')
  }
  if (meta.modelGeometry && ['step', 'stp', 'iges', 'igs', 'stl'].includes(doc.ext)) {
    const geometry = meta.modelGeometry
    const lines = ['## 三维几何统计（OCP/OCCT）']
    if (Array.isArray(geometry.bboxMm) && geometry.bboxMm.length === 3) lines.push('- 外包尺寸：' + geometry.bboxMm.join(' × ') + ' mm')
    if (geometry.volumeMm3 !== undefined) lines.push('- 体积：' + geometry.volumeMm3 + ' mm³')
    if (geometry.areaMm2 !== undefined) lines.push('- 表面积：' + geometry.areaMm2 + ' mm²')
    if (geometry.solidCount !== undefined) {
      lines.push('- 实体 / 壳 / 面 / 边：' + [geometry.solidCount, geometry.shellCount, geometry.faceCount, geometry.edgeCount].join(' / '))
    }
    if (geometry.surfaceTypes && typeof geometry.surfaceTypes === 'object' && Object.keys(geometry.surfaceTypes).length) {
      lines.push('- 曲面类型：' + Object.entries(geometry.surfaceTypes).map(([key, value]) => key + ' ' + value).join('、'))
    }
    if (geometry.cylinderFaces !== undefined) lines.push('- 圆柱面：' + geometry.cylinderFaces + ' 个')
    if (Array.isArray(geometry.holes) && geometry.holes.length) {
      lines.push('- 孔候选（整圈向内的圆柱面）：' + geometry.holes.map((item) => 'Φ' + item.diameterMm + ' × ' + item.count).join('、'))
    } else if (geometry.engine) {
      lines.push('- 孔候选：未发现整圈向内的圆柱面')
    }
    push('三维几何统计', lines, 'model')
  }
  if (meta.modelGeometry && ['step', 'stp', 'iges', 'igs', 'stl'].includes(doc.ext) && (Array.isArray(meta.modelGeometry.features) || meta.modelGeometry.featureCounts)) {
    const geometry = meta.modelGeometry
    const featureLines = ['## 加工特征清单（OCP 几何规则识别）']
    const featureText = featureSummaryText(geometry.featureCounts)
    featureLines.push('- 特征统计：' + (featureText || '未识别到孔/口袋/台阶/通道/倒角/圆角特征'))
    if (geometry.healing && geometry.healing.accepted === false) featureLines.push('- 几何清理：未通过校验，特征按原始形状识别')
    if (Array.isArray(geometry.featureWarnings) && geometry.featureWarnings.length) featureLines.push('- 说明：' + geometry.featureWarnings.slice(0, 4).join('；'))
    const features = Array.isArray(geometry.features) ? geometry.features : []
    if (features.length) {
      featureLines.push('', '| 序号 | 特征 | 置信度 | 面数 | 主要尺寸 | 外廓 (mm) | 开口 |')
      featureLines.push('| --- | --- | --- | --- | --- | --- | --- |')
      features.slice(0, 80).forEach((item, index) => {
        const sizes = []
        if (item.diameterMm !== undefined && item.diameterMm !== null) sizes.push('Φ' + item.diameterMm + ' mm')
        if (item.depthMm !== undefined && item.depthMm !== null) sizes.push('深 ' + item.depthMm + ' mm')
        const extent = Array.isArray(item.extentMm) ? item.extentMm.join(' × ') : '—'
        const confidence = item.confidence === 'high' ? '高' : item.confidence === 'medium' ? '中' : '低'
        featureLines.push('| ' + (index + 1) + ' | ' + (FEATURE_LABELS[item.class] || item.class) + ' | ' + confidence + ' | ' + (item.faceCount || 0) + ' | ' + (sizes.join('，') || '—') + ' | ' + extent + ' | ' + (item.openings === undefined ? '—' : item.openings) + ' |')
      })
      if (features.length > 80) featureLines.push('', '仅列出前 80 个特征，共 ' + features.length + ' 个')
    }
    push('加工特征', featureLines, 'features')
  }

  if (meta.entities && meta.entities.length) {
    const layerLines = ['## 图层与图块', '| 实体 | 数量 | 含义 |', '| --- | --- | --- |']
    for (const [key, count] of meta.entities.slice(0, 14)) layerLines.push('| ' + labelOf(key) + ' | ' + count + ' | ' + (ENTITY_HINTS[key] || '') + ' |')
    if (meta.layerStats && meta.layerStats.length) layerLines.push('', '图层分布（按实体数）：' + meta.layerStats.map(([name, count]) => name + ' ' + count).join('、'))
    if (meta.blocks && meta.blocks.length) layerLines.push('', '图块定义（' + meta.blocks.length + '）：' + meta.blocks.slice(0, 40).join('、'))
    push('图层与图块', layerLines, 'layer')
  }

  if (geometry.processRoute || (geometry.processSteps && geometry.processSteps.length) || (groups.process && groups.process.length)) {
    const processLines = ['## 工艺路线线索']
    if (geometry.processRoute) processLines.push('- 工序顺序：' + geometry.processRoute)
    if (geometry.processSteps && geometry.processSteps.length) {
      processLines.push('', '| 序号 | 工序 |', '| --- | --- |')
      for (const step of geometry.processSteps.slice(0, 60)) processLines.push('| ' + step.seq + ' | ' + step.name + ' |')
    }
    if (groups.process && groups.process.length) processLines.push('', '文字里的工序关键词：' + groups.process.slice(0, 40).join('、'))
    push('工艺路线', processLines, 'process')
  }

  if (groups.tech && groups.tech.length) {
    push('技术要求', ['## 技术要求与说明', ...groups.tech.slice(0, 80).map((item) => '- ' + item)], 'tech')
  }

  const textLines = []
  if (groups.labels && groups.labels.length) textLines.push('字段与标签：' + groups.labels.slice(0, 80).join('、'))
  if (groups.numbers && groups.numbers.length) textLines.push('数值/尺寸文字：' + groups.numbers.slice(0, 120).join('、'))
  if (groups.other && groups.other.length) textLines.push('其他文字：' + groups.other.slice(0, 120).join('；'))
  if (textLines.length) {
    const bounds = chunkBoundsOf(options)
    const pieces = chunkText(textLines.join('\n\n'), bounds.size, bounds.overlap)
    pieces.forEach((piece, index) => chunks.push({ title: doc.name + ' · 图纸文字清单' + (pieces.length > 1 ? ' ' + (index + 1) : ''), text: piece, part: 'text' }))
  }
  // 分类有上限，已抽取但没进任何分类的文字用“全文补充分段”兜底，保证都能被检索到
  const included = new Set()
  for (const key of ['tech', 'process', 'labels', 'numbers', 'other']) {
    for (const value of groups[key] || []) included.add(String(value))
  }
  const remainder = String(doc.text || '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && !included.has(line))
  if (remainder.length) {
    const remainderBounds = chunkBoundsOf(options)
    chunkText(remainder.join('\n'), remainderBounds.size, remainderBounds.overlap).forEach((piece, index) => {
      chunks.push({ title: doc.name + ' · 图纸文字全文' + (remainder.length > 1 ? ' ' + (index + 1) : ''), text: piece, part: 'text' })
    })
  }

  if (doc.ext === 'dwg') {
    const dwgLines = ['## DWG 解析边界', '- DWG 是闭源二进制格式：本插件只索引文件名、版本与大小，不解析正文与几何。']
    if (meta.release) dwgLines.push('- 版本：' + meta.release)
    if (meta.bytes) dwgLines.push('- 文件大小：' + Math.round(meta.bytes / 1024) + ' KB')
    if (meta.related && meta.related.length) dwgLines.push('- 同名可解析文件：' + meta.related.join('、'))
    dwgLines.push('- 建议：从 CAD 另存为 DXF/PDF 后再训练，就能检索标题栏、技术要求与尺寸。')
    push('DWG 解析边界', dwgLines, 'boundary')
  }

  if (meta.interpretation && meta.interpretation.summary) {
    push('这张图是什么', ['## 图纸类型', '', meta.interpretation.summary], 'interpret')
  }
  chunks.push(...aiChunkList(doc))
  return chunks
}

const OCR_UNAVAILABLE_REASON = /没有可 import|OCR 不可用|OCR 已在插件设置里关闭|OCR 模块未加载|找不到 OCR 脚本/

/** 读取 OCR 结果状态，兼容没有 ocrState 字段的历史数据 */
function ocrStateOfMeta(meta) {
  if (!meta || typeof meta !== 'object') return ''
  if (typeof meta.ocrState === 'string' && meta.ocrState) return meta.ocrState
  if (meta.ocr) return 'done'
  const reason = typeof meta.ocrReason === 'string' ? meta.ocrReason : ''
  if (!reason) return ''
  if (OCR_UNAVAILABLE_REASON.test(reason)) return 'unavailable'
  if (reason.indexOf('未识别到文字') >= 0) return 'empty'
  return 'error'
}

/** OCR 可用后，只补抽上次没跑成 OCR 的图片与扫描 PDF；已识别或确认无文字的缓存不再重跑 */
function ocrNeedsRefresh(doc, ready) {
  if (!ready || !doc) return false
  if (doc.kind !== 'image' && doc.ext !== 'pdf') return false
  const state = ocrStateOfMeta(doc.meta)
  return !state || state === 'unavailable' || state === 'disabled' || state === 'error'
}

/** OCP 可用后，只补算缓存里还没有真实几何统计的三维模型 */
function modelGeometryNeedsRefresh(doc) {
  if (!doc) return false
  const ext = String(doc.ext || '').toLowerCase()
  if (!['step', 'stp', 'iges', 'igs', 'stl'].includes(ext)) return false
  const meta = doc.meta || {}
  if (meta.modelGeometryMissed) return false
  const geometry = meta.modelGeometry
  return !(geometry && typeof geometry === 'object' && geometry.engine && geometry.version === MODEL_GEOMETRY_VERSION)
}

/** PCB/EDA 工程文本按二级标题分节：器件、网络、叠层、布线分别入不同分段，方便定位。 */
function splitEngineeringSections(text) {
  const sections = []
  let current = null
  for (const line of String(text || '').split('\n')) {
    if (line.startsWith('## ')) {
      if (current) sections.push(current)
      current = { heading: line.slice(3).trim(), lines: [line] }
    } else {
      if (!current) current = { heading: '', lines: [] }
      current.lines.push(line)
    }
  }
  if (current) sections.push(current)
  return sections.map((item) => ({ heading: item.heading, text: item.lines.join('\n').trim() })).filter((item) => item.text)
}

function pcbSectionPart(heading) {
  const name = String(heading || '')
  if (/解析边界/.test(name)) return 'boundary'
  if (/器件|器件清单|BOM|符号清单|封装/.test(name)) return 'pcb-parts'
  if (/网络|标签|信号/.test(name)) return 'pcb-nets'
  if (/叠层/.test(name)) return 'pcb-stackup'
  if (/布线|走线|过孔|板框/.test(name)) return 'pcb-routing'
  if (/文字|丝印/.test(name)) return 'pcb-text'
  return 'pcb'
}

function buildPcbChunks(doc, options = {}) {
  const meta = doc.meta || {}
  const bounds = chunkBoundsOf(options)
  const chunks = []
  const overview = ['## 工程文件概况', '- 文件：' + doc.rel, '- 格式：' + formatLabelOf(doc.ext)]
  if (meta.schema) overview.push('- Schema：' + meta.schema)
  if (meta.version) overview.push('- 版本：' + meta.version)
  if (meta.units) overview.push('- 单位：' + meta.units)
  if (meta.sizeMm) overview.push('- 外包尺寸：' + meta.sizeMm)
  chunks.push({ title: doc.name + ' · 工程文件概况', text: overview.join('\n'), part: 'pcb' })
  const sections = splitEngineeringSections(doc.text)
  for (const section of sections) {
    const part = pcbSectionPart(section.heading)
    const pieces = chunkText(section.text, bounds.size, bounds.overlap)
    pieces.forEach((piece, index) => {
      chunks.push({
        title: doc.name + ' · ' + (section.heading || '工程文字') + (pieces.length > 1 ? ' ' + (index + 1) : ''),
        text: piece,
        part,
      })
    })
  }
  if (!sections.length) {
    chunkText(doc.text || '', bounds.size, bounds.overlap).forEach((piece, index) => {
      chunks.push({ title: doc.name + ' · 工程文字' + (index ? ' ' + (index + 1) : ''), text: piece, part: 'pcb' })
    })
  }
  chunks.push(...aiChunkList(doc))
  return chunks
}

function buildChunks(doc, options = {}) {
  const chunks = []
  if (doc.kind === 'image') {
    const meta = doc.meta || {}
    const ocr = meta.ocr || null
    const lines = ['## 图片概况', '- 文件：' + doc.rel, '- 格式：' + (IMAGE_FORMATS[doc.ext] || doc.ext)]
    if (meta.dimensions) lines.push('- 像素尺寸：' + meta.dimensions)
    if (meta.bytes) lines.push('- 文件大小：' + Math.round(meta.bytes / 1024) + ' KB')
    const recognition = meta.recognition || null
    if (recognition && recognition.product) lines.push('- 产品：' + recognition.product)
    if (recognition && recognition.parts && recognition.parts.length) lines.push('- 零件/部件：' + recognition.parts.slice(0, 12).join('、'))
    if (recognition && recognition.dimensions && recognition.dimensions.length) lines.push('- 关键尺寸：' + recognition.dimensions.slice(0, 10).join('、'))
    if (!recognition || !recognition.product) {
      const nameHint = doc.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
      if (nameHint) lines.push('- 文件名线索：' + nameHint)
    }
    const ocrState = ocrStateOfMeta(meta)
    if (ocr) {
      lines.push('- OCR：' + (ocr.engine || 'macOS Vision') + '，识别 ' + (ocr.chars || 0) + ' 字')
      lines.push('', '图片里的文字来自 OCR 识别（可能有误差）；标题栏、材料、尺寸等文字请以原图为准。')
    } else if (ocrState === 'disabled') {
      lines.push('- OCR 未启用：插件设置里关闭了 OCR，图片里的文字未进入检索')
    } else if (meta.ocrReason) {
      const label = ocrState === 'empty' ? 'OCR 未识别到文字' : ocrState === 'error' ? 'OCR 执行失败' : 'OCR 不可用'
      lines.push('- ' + label + '：' + meta.ocrReason)
    } else {
      lines.push('', '图片未做 OCR：图里的文字与尺寸不会进入检索；需要检索图片内容时，请先确认 OCR 组件可用并重新训练。')
    }
    chunks.push({ title: doc.name + ' · 图片概况', text: lines.join('\n'), part: 'image' })
    chunks.push(...recognitionChunks(doc))
    if (doc.text) {
      const imageBounds = chunkBoundsOf(options)
      const pieces = chunkText(doc.text, imageBounds.size, imageBounds.overlap)
      pieces.forEach((piece, index) => {
        chunks.push({ title: doc.name + ' · 图片识别文字' + (pieces.length > 1 ? ' ' + (index + 1) : ''), text: piece, part: 'image-text' })
      })
    }
    chunks.push(...aiChunkList(doc))
    return chunks
  }
  if (isPcbExt(doc.ext)) return buildPcbChunks(doc, options)
  if (doc.kind === 'drawing') return buildDrawingChunks(doc, options)
  const meta = doc.meta || {}
  const documentBounds = chunkBoundsOf(options)
  const pieces = chunkText(doc.text || '', documentBounds.size, documentBounds.overlap)
  if (!pieces.length) {
    chunks.push({ title: doc.name, text: doc.rel + '（' + formatLabelOf(doc.ext) + '，无可抽取正文）', part: 'meta' })
  } else {
    pieces.forEach((piece, index) => {
      chunks.push({ title: index === 0 ? doc.name : doc.name + ' #' + (index + 1), text: piece, part: 'text' })
    })
  }
  chunks.push(...recognitionChunks(doc))
  if (meta.ocr) {
    chunks.push({
      title: doc.name + ' · OCR 识别说明',
      text: ['## OCR 识别说明', '- 文件：' + doc.rel, '- 原文件没有可抽取的文本层，已用 ' + (meta.ocr.engine || 'macOS Vision') + ' OCR 识别 ' + (meta.ocr.pages || 1) + ' 页、' + (meta.ocr.chars || 0) + ' 字。', '- 识别文字可能有误差，涉及尺寸/材料/公差时请以原图为准。'].join('\n'),
      part: 'ocr',
    })
  }
  chunks.push(...aiChunkList(doc))
  return chunks
}

const REGISTRY_FILE = 'datasets.json'
const DATA_DIR = 'data'
const DEFAULT_CONFIG = { chunkSize: CHUNK_SIZE, overlap: CHUNK_OVERLAP, topK: 6, aiEnabled: true }

const msg = (error) => (error && error.message ? error.message : String(error))

const SKIP_REASON_LABELS = {
  tooLarge: '超过单文件大小上限',
  tooMany: '超过单库文件数量上限',
  unreadable: '读不到或目录不可访问',
  empty: '空文件',
  unsupported: '格式不在支持列表',
}

function emptySkippedReasons() {
  return { tooLarge: 0, tooMany: 0, unreadable: 0, empty: 0, unsupported: 0 }
}

function emptyStats() {
  return { files: 0, docs: 0, drawings: 0, images: 0, pcbs: 0, programs: 0, chunks: 0, bytes: 0, skipped: 0, lowConfidence: 0, skippedReasons: emptySkippedReasons(), skippedLarge: [] }
}

/** 由 docs 反算统计：训练与「从知识库移除」共用同一套口径，避免两个数字打架。 */
function statsOfDocs(docs, extra = {}) {
  return {
    files: docs.length,
    docs: docs.filter((doc) => doc.kind === 'doc').length,
    drawings: docs.filter((doc) => doc.kind === 'drawing').length,
    images: docs.filter((doc) => doc.kind === 'image').length,
    pcbs: docs.filter((doc) => isPcbExt(doc.ext)).length,
    programs: docs.filter((doc) => isProgramExt(doc.ext)).length,
    chunks: docs.reduce((sum, doc) => sum + (doc.chunks || []).length, 0),
    bytes: docs.reduce((sum, doc) => sum + (doc.size || 0), 0),
    skipped: Number(extra.skipped) || 0,
    skippedReasons: extra.skippedReasons || emptySkippedReasons(),
    skippedLarge: Array.isArray(extra.skippedLarge) ? extra.skippedLarge.slice(0, 20) : [],
    lowConfidence: docs.filter((doc) => doc.confidence === 'low').length,
  }
}

function newId(prefix) {
  return prefix + '-' + crypto.randomBytes(4).toString('hex')
}

function readJson(file, fallback) {
  try { return JSON.parse(readText(file)) } catch { return fallback }
}

function writeJson(file, data) {
  try {
    ensureDir(path.dirname(file))
    fs.writeFileSync(file, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

function dirOf(rel) {
  const value = path.dirname(rel)
  return value === '.' ? '' : value.replace(/\\/g, '/')
}

/** 工作区定位：显式配置 > 环境变量 > 宿主状态文件里的默认工作区 > PLANB_HOME/workspace > cwd。 */
function resolveWorkspaceRoot(explicit, runRoot) {
  const candidates = []
  const push = (value) => {
    if (typeof value !== 'string') return
    const trimmed = value.trim()
    if (!trimmed) return
    const expanded = trimmed.replace(/^~(?=$|\/)/, process.env.HOME || '')
    const abs = path.resolve(expanded)
    if (!candidates.includes(abs)) candidates.push(abs)
  }
  push(explicit)
  push(runRoot)
  push(process.env.PLANB_WORKSPACE)
  push(process.env.PLANB_WORKSPACE_DIR)
  const home = process.env.PLANB_HOME || process.env.PLANB_USER_DATA || path.join(process.env.HOME || '', '.planb-dsh')
  try {
    const state = readJson(path.join(home, 'planb-state.json'), null)
    const workspaces = state && Array.isArray(state.workspaces) ? state.workspaces : []
    const hit = workspaces.find((item) => item && item.id === state.defaultWorkspaceId) || workspaces[0]
    if (hit && typeof hit.path === 'string') push(hit.path)
  } catch {}
  push(path.join(home, 'workspace'))
  push(process.cwd())
  for (const candidate of candidates) {
    if (isDir(candidate) && path.basename(candidate) !== INDEX_DIR) return candidate
  }
  return candidates[0] || process.cwd()
}

/** 索引里的路径：在工作区里就用相对路径，否则给绝对路径。 */
function toDisplay(abs, wsRoot) {
  const rel = path.relative(wsRoot, abs)
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/')
  return abs.split(path.sep).join('/')
}

/**
 * 扫描资料范围。除文件清单外还带回“为什么没进索引”：超大、超出数量上限、读不到、
 * 空文件与不支持的扩展名分开计数，训练日志里能明确告诉用户缺了什么。
 */
function walkRoots(roots, wsRoot) {
  const files = []
  const seen = new Set()
  const skippedReasons = { tooLarge: 0, tooMany: 0, unreadable: 0, empty: 0, unsupported: 0 }
  const skippedLarge = []
  let skipped = 0
  let capped = false
  const display = (abs) => {
    const rel = path.relative(wsRoot, abs)
    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/')
    return abs.split(path.sep).join('/')
  }
  const addFile = (abs, ext, stat) => {
    if (seen.has(abs)) return
    if (!stat) { skipped += 1; skippedReasons.unreadable += 1; return }
    if (stat.size === 0) { skipped += 1; skippedReasons.empty += 1; return }
    const limit = maxBytesFor(ext, KIND_OF(ext))
    if (stat.size > limit) {
      skipped += 1
      skippedReasons.tooLarge += 1
      if (skippedLarge.length < 20) skippedLarge.push({ name: path.basename(abs), sizeMb: Math.round(stat.size / 1024 / 1024) })
      return
    }
    seen.add(abs)
    files.push({ abs, display: display(abs), ext, size: stat.size, mtime: Math.round(stat.mtimeMs) })
  }
  const visit = (dir, depth) => {
    if (depth > MAX_DEPTH || files.length >= MAX_FILES) return
    let entries = []
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { skipped += 1; skippedReasons.unreadable += 1; return }
    for (const entry of entries) {
      if (files.length >= MAX_FILES) { capped = true; return }
      if (entry.name.startsWith('.')) continue
      const abs = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || SKIP_DIRS.has(entry.name.toLowerCase())) continue
        visit(abs, depth + 1)
        continue
      }
      if (!entry.isFile()) continue
      const ext = path.extname(entry.name).normalize('NFKC').slice(1).toLowerCase()
      if (!isSupportedExt(ext)) {
        skipped += 1
        skippedReasons.unsupported += 1
        continue
      }
      let stat = null
      try { stat = fs.statSync(abs) } catch { skipped += 1; skippedReasons.unreadable += 1; continue }
      addFile(abs, ext, stat)
    }
  }
  for (const root of roots) {
    const abs = path.resolve(root)
    if (!fs.existsSync(abs)) { skipped += 1; skippedReasons.unreadable += 1; continue }
    let stat = null
    try { stat = fs.statSync(abs) } catch { skipped += 1; skippedReasons.unreadable += 1; continue }
    if (stat.isDirectory()) {
      visit(abs, 0)
    } else {
      const ext = path.extname(abs).normalize('NFKC').slice(1).toLowerCase()
      if (isSupportedExt(ext)) addFile(abs, ext, stat)
      else { skipped += 1; skippedReasons.unsupported += 1 }
    }
  }
  if (capped) skippedReasons.tooMany = Math.max(1, skippedReasons.tooMany)
  return { files, skipped, skippedReasons, skippedLarge, capped }
}

function buildLexical(docs) {
  const chunks = []
  docs.forEach((doc) => {
    (doc.chunks || []).forEach((chunk, index) => {
      chunks.push({
        ref: chunks.length,
        id: doc.path + '#' + index,
        index,
        path: doc.path,
        name: doc.name,
        ext: doc.ext,
        kind: doc.kind,
        title: chunk.title,
        part: chunk.part || 'text',
        text: chunk.text,
        confidence: doc.confidence,
      })
    })
  })
  const postings = new Map()
  const lengths = new Array(chunks.length).fill(0)
  chunks.forEach((chunk, i) => {
    const tokens = tokenize(chunk.title + '\n' + chunk.text + '\n' + chunk.name + '\n' + chunk.path)
    lengths[i] = tokens.length
    const local = new Map()
    for (const token of tokens) local.set(token, (local.get(token) || 0) + 1)
    for (const [token, tf] of local) {
      let list = postings.get(token)
      if (!list) { list = []; postings.set(token, list) }
      list.push([i, tf])
    }
  })
  const total = lengths.reduce((sum, value) => sum + value, 0)
  return { chunks, postings, lengths, avgLength: lengths.length ? total / lengths.length : 1 }
}

function makeSnippet(text, terms, radius = 130) {
  const lower = text.toLowerCase()
  let at = -1
  for (const term of terms) {
    const found = lower.indexOf(term)
    if (found >= 0 && (at < 0 || found < at)) at = found
  }
  if (at < 0) return text.slice(0, radius * 2)
  const start = Math.max(0, at - radius)
  const end = Math.min(text.length, at + radius)
  return (start > 0 ? '…' : '') + text.slice(start, end).replace(/\s+/g, ' ') + (end < text.length ? '…' : '')
}

function similarityOf(score) {
  return Math.round((1 - Math.exp(-score / 6)) * 100)
}

/** 宿主把模型服务放在 ctx.get('llm')（兼容层只在 localServices 里），两种都试。 */
function llmOf(ctx) {
  try {
    if (ctx.llm && typeof ctx.llm.complete === 'function') return ctx.llm
    if (typeof ctx.get === 'function') {
      const service = ctx.get('llm')
      if (service && typeof service.complete === 'function') return service
    }
  } catch {
    // 探测失败即视为没有可用的模型服务。
  }
  return null
}

/** 从宿主暴露的模型列表里挑一个同时支持视觉、允许发图且可用的模型 */
function pickVisionModel(model) {
  if (!model || typeof model.models !== 'function') return null
  try {
    const list = model.models()
    if (!Array.isArray(list)) return null
    return list.find((item) => item && item.vision && item.allowImages && item.available !== false) || null
  } catch {
    return null
  }
}

function createStore(ctx) {
  const store = {
    wsRoot: '',
    registry: null,
    indexes: new Map(),
    lexical: new Map(),
    jobs: new Map(),
    lastError: '',
  }

  const allowedRoot = () => (ctx.config && typeof ctx.config.root === 'string' ? ctx.config.root : '')
  /**
   * 资料目录输入规范化：~ 展开；相对路径按知识库工作区解析，而不是宿主进程的 cwd。
   * 绝对路径不受限，用户可以把任意本地目录加入资料范围。
   */
  const normalizeRootInput = (value) => {
    const text = String(value || '').trim()
    if (!text) return ''
    if (text === '~') return process.env.HOME || text
    if (text.startsWith('~/') || text.startsWith('~\\')) return path.resolve(process.env.HOME || '', text.slice(2))
    return path.isAbsolute(text) ? path.resolve(text) : path.resolve(store.wsRoot, text)
  }
  const ocrOptions = () => {
    const config = ctx.config || {}
    return {
      enabled: config.ocrEnabled !== false,
      pythonPath: typeof config.pythonPath === 'string' ? config.pythonPath.trim() : '',
      maxPages: Math.max(1, Math.min(8, Number(config.ocrMaxPages) || 3)),
    }
  }
  let ocrRunner = null
  let ocrRunnerKey = ''
  const getOcrRunner = () => {
    if (!ocrModule || typeof ocrModule.createOcrRunner !== 'function') return null
    const options = ocrOptions()
    const key = options.pythonPath + '|' + options.maxPages
    if (!ocrRunner || ocrRunnerKey !== key) {
      const logger = ctx.logger && typeof ctx.logger.warn === 'function' ? ctx.logger : null
      ocrRunner = ocrModule.createOcrRunner({ pythonPath: options.pythonPath, maxPages: options.maxPages, logger })
      ocrRunnerKey = key
    }
    return ocrRunner
  }
  const ocrStatus = (force) => {
    if (!ocrOptions().enabled) return { available: false, engine: '', python: '', reason: 'OCR 已在插件设置里关闭' }
    const runner = getOcrRunner()
    if (!runner) return { available: false, engine: '', python: '', reason: 'OCR 模块未加载（缺少 host/ocr.js 或 native/ocr_drawings.py）' }
    try { return runner.status(force) } catch (error) { return { available: false, engine: '', python: '', reason: msg(error) } }
  }

  let modelInspector = null
  const getModelInspector = () => {
    if (!modelGeometryModule || typeof modelGeometryModule.createModelInspector !== 'function') return null
    if (!modelInspector) {
      const options = ocrOptions()
      modelInspector = modelGeometryModule.createModelInspector({
        pythonPath: options.pythonPath,
        logger: ctx.logger || null,
      })
    }
    return modelInspector
  }
  const modelGeometryStatus = (force) => {
    const inspector = getModelInspector()
    if (!inspector) return { available: false, engine: '', python: '', reason: '几何解析模块未加载（缺少 host/model_geometry.js 或 native/model_inspect.py）' }
    try { return inspector.status(force) } catch (error) { return { available: false, engine: '', python: '', reason: msg(error) } }
  }

  /** 把 OCP 几何统计合并进抽取结果；只补更准确的三维数值，不覆盖已有文字与图纸字段 */
  const mergeModelGeometry = (base, ext, geometry) => {
    const meta = Object.assign({}, base.meta)
    const bbox = Array.isArray(geometry.bboxMm) ? geometry.bboxMm.map((value) => Number(value)) : null
    meta.modelGeometry = {
      version: MODEL_GEOMETRY_VERSION,
      engine: geometry.engine || 'OCP/OCCT',
      bboxMm: bbox && bbox.length === 3 && bbox.every((value) => Number.isFinite(value)) ? bbox : undefined,
      volumeMm3: Number.isFinite(Number(geometry.volumeMm3)) ? Number(geometry.volumeMm3) : undefined,
      areaMm2: Number.isFinite(Number(geometry.areaMm2)) ? Number(geometry.areaMm2) : undefined,
      solidCount: Number(geometry.solidCount) || 0,
      shellCount: Number(geometry.shellCount) || 0,
      faceCount: Number(geometry.faceCount) || 0,
      edgeCount: Number(geometry.edgeCount) || 0,
      surfaceTypes: geometry.surfaceTypes && typeof geometry.surfaceTypes === 'object' ? geometry.surfaceTypes : {},
      cylinderFaces: Number(geometry.cylinderFaces) || 0,
      holes: Array.isArray(geometry.holes) ? geometry.holes.slice(0, 80) : [],
      features: Array.isArray(geometry.features) ? geometry.features.slice(0, 200) : [],
      featureCounts: geometry.featureCounts && typeof geometry.featureCounts === 'object' ? geometry.featureCounts : {},
      featureWarnings: Array.isArray(geometry.featureWarnings) ? geometry.featureWarnings.slice(0, 12) : [],
      healing: geometry.healing && typeof geometry.healing === 'object' ? geometry.healing : undefined,
    }
    const isStep = ext === 'step' || ext === 'stp'
    if ((isStep || ext === 'iges' || ext === 'igs') && meta.modelGeometry.bboxMm) {
      meta.bbox = meta.modelGeometry.bboxMm
      meta.sizeMm = meta.modelGeometry.bboxMm.join(' × ') + ' mm'
      meta.bboxNote = isStep ? 'OCP 几何计算（含装配变换）' : 'OCP 几何计算'
    }
    if (Number(geometry.solidCount) > 0) meta.bodies = Number(geometry.solidCount)
    return { ...base, meta }
  }

  /** 同步抽取后，对图片/无文本层 PDF 追加 macOS Vision OCR 文本；OCR 不可用时如实降级。 */
  const extractWithOcr = async (absPath, ext) => {
    const base = extractFile(absPath, ext)
    const isImage = Boolean(IMAGE_FORMATS[ext])
    const isPdf = ext === 'pdf'
    const isModel = ['step', 'stp', 'iges', 'igs', 'stl'].includes(ext)
    if (!isImage && !isPdf) {
      if (!isModel) return base
      const inspector = getModelInspector()
      if (!inspector) return base
      let geometry = null
      try { geometry = await inspector.inspect(absPath, ext) } catch { geometry = null }
      if (!geometry) {
        // OCP 可用但文件解析失败时记录已尝试，增量训练不再每次重抽；全量重训或文件改动后会重试
        if (typeof inspector.available === 'function' && inspector.available()) {
          return { ...base, meta: Object.assign({}, base.meta, { modelGeometryMissed: true }) }
        }
        return base
      }
      return mergeModelGeometry(base, ext, geometry)
    }
    const withMeta = (extra, note) => {
      const next = { ...base, meta: Object.assign({}, base.meta, extra) }
      if (note !== undefined) next.note = note
      return next
    }
    if (isPdf) {
      const textLength = String(base.text || '').trim().length
      const missingGlyphs = Number(base.meta && base.meta.missingGlyphs) || 0
      const cleanTextLayer = textLength >= 20 && missingGlyphs === 0 && (base.confidence === 'high' || base.confidence === 'medium')
      // 无文本层、或文本层质量差（低置信/缺字形）时才回退 OCR；正常文本层不重复识别
      const shouldOcr = !cleanTextLayer && textLength < 500
      if (!shouldOcr) return withMeta({ ocrState: 'not-needed' })
    }
    if (!ocrOptions().enabled) return withMeta({ ocrState: 'disabled' })
    const status = ocrStatus()
    if (!status.available) {
      return withMeta({ ocrState: 'unavailable', ocrReason: status.reason || 'OCR 不可用' })
    }
    try {
      const result = isImage
        ? await getOcrRunner().recognizeImage(absPath)
        : await getOcrRunner().recognizePdf(absPath)
      if (!result || result.ok !== true) {
        const reason = result && result.error ? String(result.error) : 'OCR 执行失败'
        return withMeta({ ocrState: 'error', ocrReason: reason })
      }
      const ocrText = String(result.text || '').trim()
      if (!ocrText) {
        return withMeta(
          { ocrState: 'empty', ocrReason: '未识别到文字（可能是纯图形/渲染图，或文字过小、过模糊）' },
          isImage ? '图片 OCR 已执行，但没有识别到文字；可能是纯图形/3D 渲染图，或文字过小、过模糊' : base.note,
        )
      }
      return {
        ...base,
        text: [String(base.text || '').trim(), ocrText].filter(Boolean).join('\n').trim(),
        meta: Object.assign({}, base.meta, {
          pages: base.meta && base.meta.pages ? base.meta.pages : result.pages,
          ocrState: 'done',
          ocr: {
            engine: result.engine || 'macOS Vision',
            mode: isImage ? 'image' : 'pdf',
            chars: ocrText.length,
            lines: Array.isArray(result.lines) ? result.lines.length : 0,
            pages: Number(result.pages) || 1,
          },
        }),
        confidence: 'medium',
        note: isImage
          ? '图片文字来自 macOS Vision OCR，可能有误差；尺寸与材料请以原图为准'
          : 'PDF 没有可抽取的文本层，已用 macOS Vision OCR 识别，可能有误差',
      }
    } catch (error) {
      return withMeta({ ocrState: 'error', ocrReason: msg(error) })
    }
  }
  store.ocrStatus = ocrStatus

  let previewRenderer = null
  const getPreviewRenderer = () => {
    if (!previewModule || typeof previewModule.createPreviewRenderer !== 'function') return null
    if (!previewRenderer) {
      const options = ocrOptions()
      previewRenderer = previewModule.createPreviewRenderer({
        pythonPath: options.pythonPath,
        timeoutMs: 8000,
        maxOutputBytes: 24 * 1024 * 1024,
      })
    }
    return previewRenderer
  }
  store.previewStatus = () => ({ available: Boolean(getPreviewRenderer()), module: Boolean(previewModule) })

  /** 文件预览图：DXF/PDF/STL/STEP 由宿主生成 SVG/PNG，图片直接回原图；DWG 借用同名 DXF/PDF。 */
  store.previewOf = async (id, rel) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const doc = (store.entryOf(id).docs || []).find((item) => item.path === rel)
    if (!doc) throw new Error('文件不在索引中')
    const renderer = getPreviewRenderer()
    if (!renderer) throw new Error('预览模块未加载，请重启 PlanB 后再试')
    let abs = store.resolveAbs(id, doc.path)
    let ext = doc.ext
    let note = ''
    if (ext === 'dwg') {
      const related = Array.isArray(doc.meta && doc.meta.related) ? doc.meta.related : []
      const sibling = related.find((item) => /.(dxf|pdf)$/i.test(item))
      if (sibling) {
        const candidate = path.isAbsolute(sibling) ? sibling : path.resolve(store.wsRoot, sibling)
        if (fs.existsSync(candidate)) {
          abs = candidate
          ext = path.extname(candidate).slice(1).toLowerCase()
          note = 'DWG 预览借用同名 ' + ext.toUpperCase() + ' 文件'
        }
      }
    }
    const result = await renderer.generate(abs, ext, { size: (doc.meta && doc.meta.sizeMm) || '', name: doc.name })
    if (!result) throw new Error('这个格式暂时不能生成预览图')
    return { ...result, note: result.note || note, abs, ext }
  }

  /** 给视觉模型准备输入：图片用原图，PDF 渲染第一页 PNG；失败或超限返回空数组 */
  const visualAttachmentsOf = async (id, doc) => {
    try {
      const ext = String((doc && doc.ext) || '').toLowerCase()
      const abs = store.resolveAbs(id, doc.path)
      if (!abs || !fs.existsSync(abs)) return []
      if (IMAGE_FORMATS[ext]) return [{ path: abs, name: doc.name }]
      if (ext === 'pdf') {
        const renderer = getPreviewRenderer()
        if (!renderer) return []
        const preview = await renderer.generate(abs, 'pdf', {})
        if (!preview || preview.contentType !== 'image/png' || !preview.body) return []
        const buffer = Buffer.isBuffer(preview.body) ? preview.body : Buffer.from(preview.body)
        if (!buffer.length || buffer.length > 4 * 1024 * 1024) return []
        return [{ dataUrl: 'data:image/png;base64,' + buffer.toString('base64'), name: doc.name + ' 首页' }]
      }
      return []
    } catch {
      return []
    }
  }
  // 索引留在用户工作区之外：放在插件数据目录下，并按工作区哈希分目录，项目与会话不会共享注册表。
  const dataRoot = () => (ctx && typeof ctx.dir === 'string' && ctx.dir
    ? path.join(ctx.dir, '.kb-data')
    : path.join(require('node:os').tmpdir(), 'planb-kb-data'))
  const baseDir = () => path.join(dataRoot(), crypto.createHash('sha1')
    .update(String(store.wsRoot || ''))
    .digest('hex')
    .slice(0, 12))
  const registryPath = () => path.join(baseDir(), REGISTRY_FILE)
  const indexPath = (id) => path.join(baseDir(), DATA_DIR, id, 'index.json')
  const legacyIndexPath = () => path.join(baseDir(), 'index.json')

  store.loadRegistry = () => {
    const parsed = readJson(registryPath(), null)
    // 注册表存在但 datasets 为空，说明用户已经把知识库删光；此时必须保持为空。
    // 只有文件缺失或损坏时才补默认库，否则重启后删掉的库会“复活”。
    if (parsed && Array.isArray(parsed.datasets)) {
      store.registry = {
        version: typeof parsed.version === 'number' ? parsed.version : INDEX_VERSION,
        datasets: parsed.datasets,
      }
      return store.registry
    }
    const created = nowIso()
    const dataset = {
      id: 'ds-workspace',
      name: '工作区知识库',
      intro: '自动收录工作区内的工艺文档与图纸工程文件',
      createdAt: created,
      updatedAt: created,
      roots: [store.wsRoot],
      excluded: [],
      config: { ...DEFAULT_CONFIG },
      stats: emptyStats(),
      builtAt: 0,
    }
    store.registry = { version: INDEX_VERSION, datasets: [dataset] }
    store.migrateLegacy(dataset)
    store.saveRegistry()
    return store.registry
  }

  store.saveRegistry = () => writeJson(registryPath(), store.registry)

  store.migrateLegacy = (dataset) => {
    const legacy = readJson(legacyIndexPath(), null)
    if (!legacy || !Array.isArray(legacy.chunks) || !Array.isArray(legacy.files)) return false
    const byPath = new Map()
    for (const chunk of legacy.chunks) {
      if (!byPath.has(chunk.path)) byPath.set(chunk.path, [])
      byPath.get(chunk.path).push(chunk)
    }
    const docs = legacy.files.map((file) => ({
      path: file.path,
      name: file.name || path.basename(file.path),
      dir: file.dir || dirOf(file.path),
      ext: file.ext,
      kind: file.kind || 'doc',
      size: file.size || 0,
      mtime: file.mtime || 0,
      extractor: file.extractor || '',
      confidence: file.confidence || 'medium',
      note: file.note || '',
      meta: file.meta || {},
      text: file.text || '',
      chunks: (byPath.get(file.path) || []).map((chunk, index) => ({
        title: chunk.title || file.name,
        text: chunk.text || '',
        part: chunk.part || 'text',
        i: index,
      })),
    })).filter((doc) => doc.chunks.length)
    if (!docs.length) return false
    const stored = { version: INDEX_VERSION, datasetId: dataset.id, roots: dataset.roots, builtAt: legacy.builtAt || Date.now(), docs, stats: legacy.stats || emptyStats() }
    writeJson(indexPath(dataset.id), stored)
    dataset.stats = stored.stats
    dataset.builtAt = stored.builtAt
    // 旧文件被占用时保留，不影响迁移结果。
    try { fs.unlinkSync(legacyIndexPath()) } catch {}
    return true
  }

  store.ensureReady = (runRoot) => {
    const root = resolveWorkspaceRoot(allowedRoot() || runRoot)
    if (store.wsRoot !== root || !store.registry) {
      store.wsRoot = root
      // 缓存按 dataset id 建立；会话工作区变化时清空，避免结果跨工作区串用。
      store.indexes.clear()
      store.lexical.clear()
      // 一次性迁移旧版 <workspace>/.planb-kb 布局。
      const legacy = path.join(root, INDEX_DIR)
      const target = baseDir()
      try {
        if (!fs.existsSync(path.join(target, REGISTRY_FILE)) && fs.existsSync(path.join(legacy, REGISTRY_FILE))) {
          fs.mkdirSync(target, { recursive: true })
          fs.cpSync(legacy, target, { recursive: true })
        }
      } catch {
        // 复制失败时保留旧注册表。
      }
      store.loadRegistry()
    }
    return store.registry
  }

  store.getDataset = (id) => {
    store.ensureReady()
    return store.registry.datasets.find((item) => item.id === id) || null
  }

  store.readIndex = (id) => {
    const parsed = readJson(indexPath(id), null)
    if (!parsed || !Array.isArray(parsed.docs)) return { version: INDEX_VERSION, datasetId: id, builtAt: 0, docs: [], stats: emptyStats() }
    return parsed
  }

  store.entryOf = (id) => {
    if (store.indexes.has(id)) return store.indexes.get(id)
    const stored = store.readIndex(id)
    store.indexes.set(id, stored)
    store.lexical.delete(id)
    return stored
  }

  store.lexicalOf = (id) => {
    if (store.lexical.has(id)) return store.lexical.get(id)
    const entry = store.entryOf(id)
    const built = buildLexical(entry.docs || [])
    store.lexical.set(id, built)
    return built
  }

  store.createDataset = ({ name, intro, roots }) => {
    store.ensureReady()
    const created = nowIso()
    const rootInputs = (Array.isArray(roots) ? roots : []).map(normalizeRootInput).filter(Boolean)
    const dataset = {
      id: newId('ds'),
      name: (name || '').trim() || '未命名知识库',
      intro: (intro || '').trim(),
      createdAt: created,
      updatedAt: created,
      roots: rootInputs.length ? rootInputs : [store.wsRoot],
      excluded: [],
      config: { ...DEFAULT_CONFIG },
      stats: emptyStats(),
      builtAt: 0,
    }
    store.registry.datasets.unshift(dataset)
    store.saveRegistry()
    return dataset
  }

  store.updateDataset = (id, patch) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    if (typeof patch.name === 'string' && patch.name.trim()) dataset.name = patch.name.trim()
    if (typeof patch.intro === 'string') dataset.intro = patch.intro.trim()
    if (Array.isArray(patch.roots)) {
      const roots = patch.roots.map(normalizeRootInput).filter(Boolean)
      dataset.roots = roots.length ? roots : [store.wsRoot]
    }
    if (patch.config && typeof patch.config === 'object') {
      dataset.config = {
        chunkSize: Number(patch.config.chunkSize) > 100 ? Math.min(2400, Number(patch.config.chunkSize)) : dataset.config.chunkSize,
        overlap: Number(patch.config.overlap) >= 0 ? Math.min(600, Number(patch.config.overlap)) : dataset.config.overlap,
        topK: Number(patch.config.topK) > 0 ? Math.min(30, Number(patch.config.topK)) : dataset.config.topK,
        aiEnabled: typeof patch.config.aiEnabled === 'boolean' ? patch.config.aiEnabled : dataset.config.aiEnabled !== false,
      }
    }
    dataset.updatedAt = nowIso()
    store.saveRegistry()
    return dataset
  }

  store.deleteDataset = (id) => {
    store.ensureReady()
    const before = store.registry.datasets.length
    store.registry.datasets = store.registry.datasets.filter((item) => item.id !== id)
    if (store.registry.datasets.length === before) throw new Error('知识库不存在')
    store.indexes.delete(id)
    store.lexical.delete(id)
    store.jobs.delete(id)
    store.saveRegistry()
    try { fs.rmSync(path.join(baseDir(), DATA_DIR, id), { recursive: true, force: true }) } catch {}
    return true
  }

  /** 模型服务自检：有没有服务、有没有 API Key。前端设置页用它显示状态。 */
  store.llmStatus = async () => {
    const model = llmOf(ctx)
    if (!model) return { ok: true, hostBuild: HOST_BUILD, present: false, available: false, reason: 'no-service' }
    let available = true
    try {
      if (typeof model.available === 'function') available = Boolean(await model.available())
    } catch {
      available = false
    }
    const vision = available ? pickVisionModel(model) : null
    return {
      ok: true,
      hostBuild: HOST_BUILD,
      present: true,
      available,
      reason: available ? 'ok' : 'no-key',
      vision: vision ? { key: vision.key, name: vision.name || vision.key } : null,
    }
  }

  /**
   * 从知识库移除文件：只动索引与排除表，绝不删磁盘原文件。
   * 排除表让后续「增量训练」也不会把用户移除过的文件再收回来。
   */
  store.removeFiles = (id, paths) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const list = (Array.isArray(paths) ? paths : []).map((item) => String(item || '').trim()).filter(Boolean)
    if (!list.length) throw new Error('没有选中文件')
    if (store.jobs.get(id) && store.jobs.get(id).running) throw new Error('训练进行中，训练结束后再移除')
    const entry = store.entryOf(id)
    const drop = new Set(list)
    const before = entry.docs || []
    const docs = before.filter((doc) => !drop.has(doc.path))
    const removed = before.length - docs.length
    if (!removed) throw new Error('这些文件已经不在索引里')
    const stats = statsOfDocs(docs, {
      skipped: (entry.stats && entry.stats.skipped) || 0,
      skippedReasons: entry.stats && entry.stats.skippedReasons,
      skippedLarge: entry.stats && entry.stats.skippedLarge,
    })
    const stored = { ...entry, datasetId: id, docs, stats }
    writeJson(indexPath(id), stored)
    store.indexes.set(id, stored)
    store.lexical.delete(id)
    dataset.excluded = Array.from(new Set([...(dataset.excluded || []), ...list]))
    dataset.stats = stats
    dataset.updatedAt = nowIso()
    store.saveRegistry()
    return { removed, stats, excluded: dataset.excluded.length }
  }

  /** 把索引里的 display 路径解析成绝对路径，并确保它仍在该库的资料范围内。 */
  store.resolveAbs = (id, rel) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const value = String(rel || '').trim()
    if (!value) throw new Error('缺少文件路径')
    const abs = path.isAbsolute(value) ? value : path.resolve(store.wsRoot, value)
    const roots = dataset.roots && dataset.roots.length ? dataset.roots : [store.wsRoot]
    const inside = roots.some((root) => {
      const rootAbs = path.resolve(root)
      return abs === rootAbs || abs.startsWith(rootAbs + path.sep)
    })
    if (!inside) throw new Error('文件不在这个知识库的资料范围内')
    if (!fs.existsSync(abs)) throw new Error('文件不存在，可能已被移动或删除')
    return abs
  }

  /** 重命名：真实改名磁盘文件，并同步索引里的 path / name / dir。 */
  store.renameFile = (id, rel, nextName) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    if (store.jobs.get(id) && store.jobs.get(id).running) throw new Error('训练进行中，训练结束后再重命名')
    const entry = store.entryOf(id)
    const doc = (entry.docs || []).find((item) => item.path === rel)
    if (!doc) throw new Error('文件不在索引中')
    const clean = String(nextName || '').trim()
    if (!clean) throw new Error('文件名不能为空')
    if (clean.length > 120) throw new Error('文件名太长')
    if (/[\\/:*?"<>|]/.test(clean)) throw new Error('文件名不能包含 \\ / : * ? " < > |')
    if (!clean.replace(/^\^+/, '').trim()) throw new Error('文件名不合法')
    const oldAbs = store.resolveAbs(id, rel)
    // 只改名称，后缀始终沿用原文件的：即使手输带后缀也先剥掉再拼回
    const suffix = '.' + String(doc.ext || '').toLowerCase()
    let base = clean
    if (suffix.length > 1 && base.toLowerCase().endsWith(suffix)) base = base.slice(0, -suffix.length)
    base = base.trim()
    if (!base) throw new Error('文件名不能为空（后缀会保留，不用写）')
    if (base === '.' || base === '..') throw new Error('文件名不合法')
    const finalName = base + '.' + doc.ext
    if (finalName === doc.name) return { ok: true, path: doc.path, name: doc.name, unchanged: true }
    const targetAbs = path.join(path.dirname(oldAbs), finalName)
    if (fs.existsSync(targetAbs)) throw new Error('同目录下已有同名文件')
    fs.renameSync(oldAbs, targetAbs)
    const nextRel = toDisplay(targetAbs, store.wsRoot)
    doc.path = nextRel
    doc.rel = nextRel
    doc.name = finalName
    doc.dir = dirOf(nextRel)
    const stats = statsOfDocs(entry.docs, {
      skipped: (entry.stats && entry.stats.skipped) || 0,
      skippedReasons: entry.stats && entry.stats.skippedReasons,
      skippedLarge: entry.stats && entry.stats.skippedLarge,
    })
    const stored = { ...entry, datasetId: id, docs: entry.docs, stats }
    writeJson(indexPath(id), stored)
    store.indexes.set(id, stored)
    store.lexical.delete(id)
    dataset.excluded = (dataset.excluded || []).map((item) => (item === rel ? nextRel : item))
    dataset.stats = stats
    dataset.updatedAt = nowIso()
    store.saveRegistry()
    return { ok: true, path: nextRel, name: finalName }
  }

  /** 缩略图：只对图片返回原文件字节（限 6 MB），由渲染层 <img> 直接加载。 */
  store.thumbFile = (id, rel) => {
    const ext = path.extname(String(rel || '')).slice(1).toLowerCase()
    if (!IMAGE_MIME[ext]) throw new Error('这个文件不是图片')
    const abs = store.resolveAbs(id, rel)
    const stat = fs.statSync(abs)
    if (!stat.isFile()) throw new Error('不是文件')
    if (stat.size > 6 * 1024 * 1024) throw new Error('图片大于 6 MB，不生成缩略图')
    return { buffer: fs.readFileSync(abs), mime: IMAGE_MIME[ext] }
  }

  /** 分组 = 资料范围里的真实目录，递归到最深；count 是这个目录下的文件数。 */
  store.groups = (id) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const entry = store.entryOf(id)
    const docs = entry.docs || []
    const roots = dataset.roots && dataset.roots.length ? dataset.roots : [store.wsRoot]
    const out = []
    const seen = new Set()
    const countOf = (groupPath) => docs.filter((doc) => {
      const dir = doc.dir || ''
      if (!groupPath) return !dir
      return dir === groupPath || dir.startsWith(groupPath + '/')
    }).length
    const visit = (dir, depth) => {
      if (depth > MAX_DEPTH) return
      let entries = []
      try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
      for (const item of entries) {
        if (!item.isDirectory()) continue
        if (item.name.startsWith('.') || SKIP_DIRS.has(item.name)) continue
        const abs = path.join(dir, item.name)
        const rel = toDisplay(abs, store.wsRoot)
        if (seen.has(rel)) continue
        seen.add(rel)
        out.push({ path: rel, name: item.name, depth, count: countOf(rel) })
        visit(abs, depth + 1)
      }
    }
    for (const root of roots) visit(path.resolve(root), 1)
    out.sort((a, b) => a.path.localeCompare(b.path, 'zh'))
    return { ok: true, groups: out, rootCount: countOf('') }
  }

  /** 新建分组 = 在资料范围里真实 mkdir，和在系统里建文件夹等价。 */
  store.createGroup = (id, parentRel, name) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const clean = String(name || '').trim()
    if (!clean) throw new Error('分组名称不能为空')
    if (clean.length > 64) throw new Error('分组名称太长（最多 64 个字）')
    if (clean === '.' || clean === '..' || /[\\/:*?"<>|]/.test(clean)) throw new Error('分组名称不能包含 \\ / : * ? " < > |')
    let parentAbs
    if (parentRel) {
      parentAbs = store.resolveAbs(id, parentRel)
      if (!isDir(parentAbs)) throw new Error('上级分组不是一个目录')
    } else {
      const roots = dataset.roots && dataset.roots.length ? dataset.roots : [store.wsRoot]
      parentAbs = path.resolve(roots[0])
      if (!isDir(parentAbs)) throw new Error('资料范围目录不存在：' + parentAbs)
    }
    const target = path.join(parentAbs, clean)
    if (fs.existsSync(target)) throw new Error('同名分组已存在')
    fs.mkdirSync(target)
    return { ok: true, path: toDisplay(target, store.wsRoot), name: clean }
  }

  store.scan = async (id, options = {}) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const running = store.jobs.get(id)
    if (running && running.running) return running
    const job = {
      id, running: true, done: 0, total: 0, current: '', error: '',
      startedAt: Date.now(), finishedAt: 0, phase: '扫描目录', force: Boolean(options.force), logs: [],
    }
    const pushLog = (text) => {
      job.logs.push({ at: Date.now(), text: String(text) })
      if (job.logs.length > 80) job.logs.splice(0, job.logs.length - 80)
    }
    pushLog((options.force ? '全量重训' : '增量训练') + '：扫描资料目录')
    store.jobs.set(id, job)
    try {
      const previous = store.readIndex(id)
      const cache = new Map((previous.docs || []).map((doc) => [doc.path, doc]))
      const roots = dataset.roots && dataset.roots.length ? dataset.roots : [store.wsRoot]
      const dropped = new Set(dataset.excluded || [])
      const walked = walkRoots(roots, store.wsRoot)
      const files = walked.files.filter((file) => !dropped.has(file.display))
      const excluded = walked.files.length - files.length
      const skippedReasons = Object.assign(emptySkippedReasons(), walked.skippedReasons)
      const skipped = walked.skipped + excluded
      job.total = files.length
      job.phase = '抽取与识别'
      const reasonParts = Object.entries(skippedReasons)
        .filter(([, count]) => Number(count) > 0)
        .map(([key, count]) => SKIP_REASON_LABELS[key] + ' ' + count + ' 个')
      if (excluded > 0) reasonParts.push('用户排除 ' + excluded + ' 个')
      pushLog('待处理文件 ' + files.length + ' 个' + (skipped ? '；跳过 ' + skipped + ' 个' + (reasonParts.length ? '（' + reasonParts.join('、') + '）' : '') : ''))
      if (walked.skippedLarge && walked.skippedLarge.length) {
        pushLog('超过大小上限未入索引：' + walked.skippedLarge.map((item) => item.name + '（' + item.sizeMb + ' MB）').join('、') + '；可在 CAD 里另存小体积版本或单独建库')
      }
      if (walked.capped) {
        pushLog('已达到单库文件数量上限 ' + MAX_FILES + '，部分目录未扫描；建议按项目/工序拆成多个知识库')
      }
      // 每次训练都重新探测解释器：用户可能刚装好 PyObjC 或改了 pythonPath；探测有缓存，只在训练开始时强制刷新
      const ocr = ocrStatus(true)
      if (ocrOptions().enabled) {
        pushLog(ocr.available
          ? 'OCR 可用：' + (ocr.engine || 'macOS Vision') + '（图片与扫描 PDF 会识别文字）'
          : 'OCR 不可用：' + (ocr.reason || '未知原因') + '；图片/扫描 PDF 只索引文件名与元数据')
      }
      const hasModelFiles = files.some((file) => ['step', 'stp', 'iges', 'igs', 'stl'].includes(file.ext))
      let modelReady = false
      if (hasModelFiles) {
        const geometry = modelGeometryStatus(true)
        modelReady = Boolean(geometry && geometry.available)
        pushLog(modelReady
          ? '三维几何解析可用：' + (geometry.engine || 'OCP/OCCT') + '（STEP/IGES/STL 会读取真实几何统计）'
          : '三维几何解析不可用：' + ((geometry && geometry.reason) || '未知原因') + '；STEP/IGES/STL 只使用文件头统计')
      }
      const aiEnabled = !dataset.config || dataset.config.aiEnabled !== false
      const aiModel = llmOf(ctx)
      let aiAvailable = false
      if (!aiEnabled) {
        pushLog('AI 内容分析已在知识库设置里关闭')
      } else if (!aiModule) {
        pushLog('AI 内容分析模块未加载，继续使用规则抽取')
      } else if (!aiModel) {
        pushLog('AI 内容分析未启用：宿主没有提供模型服务，继续使用规则抽取')
      } else {
        try {
          aiAvailable = typeof aiModel.available === 'function' ? Boolean(await aiModel.available()) : true
        } catch {
          aiAvailable = false
        }
        pushLog(aiAvailable
          ? 'AI 内容分析可用：会用模型判断资料类型、抽取要点并按格式生成分段'
          : 'AI 内容分析不可用：尚未配置可用的模型或 API Key，继续使用规则抽取')
      }
      const visionModel = aiAvailable ? pickVisionModel(aiModel) : null
      if (aiAvailable) {
        if (visionModel) {
          pushLog('图形分析可用：' + (visionModel.name || visionModel.key) + '（图片与 PDF 首页会附带图像给模型识别）')
        } else {
          pushLog('图形分析不可用：没有同时支持图片输入且已配置 Key 的模型，图片/PDF 只按 OCR 与文字分析')
        }
      }
      const aiSignature = aiModule && typeof aiModule.aiSignature === 'function'
        ? aiModule.aiSignature(visionModel ? 'vision:' + visionModel.key : '')
        : ''
      const docs = []
      let bytes = 0
      let lowConfidence = 0
      const ocrReady = ocrOptions().enabled && Boolean(ocr && ocr.available)
      for (const file of files) {
        job.current = file.display
        const cached = !options.force ? cache.get(file.display) : null
        const cachedFresh = Boolean(cached && cached.size === file.size && cached.mtime === file.mtime && cached.extractVersion === EXTRACT_VERSION)
        const ocrRefresh = cachedFresh && ocrNeedsRefresh(cached, ocrReady)
        const modelRefresh = cachedFresh && modelReady && modelGeometryNeedsRefresh(cached)
        let doc = null
        if (cachedFresh && !ocrRefresh && !modelRefresh) {
          doc = cached
          bytes += file.size
          if (cached.confidence === 'low') lowConfidence += 1
        } else {
          let extracted
          try {
            extracted = await extractWithOcr(file.abs, file.ext)
          } catch (error) {
            extracted = { text: '', meta: {}, confidence: 'low', note: '抽取失败：' + msg(error) }
          }
          const kind = KIND_OF(file.ext)
          doc = {
            path: file.display,
            rel: file.display,
            name: path.basename(file.display),
            dir: dirOf(file.display),
            ext: file.ext,
            kind,
            size: file.size,
            mtime: file.mtime,
            extractor: formatLabelOf(file.ext) + ' 抽取器',
            confidence: extracted.confidence || 'medium',
            note: extracted.note || '',
            meta: extracted.meta || {},
            text: extracted.text || '',
            chunks: [],
            extractVersion: EXTRACT_VERSION,
          }
          if (recognizeModule && typeof recognizeModule.buildRecognition === 'function' && !isPcbExt(doc.ext)) {
            try {
              doc.meta = Object.assign({}, doc.meta, {
                recognition: recognizeModule.buildRecognition(doc, {
                  ocrText: doc.meta && doc.meta.ocr ? String(doc.text || '') : '',
                }),
              })
            } catch {
              // 识别是增强信息，失败不影响文件入索引。
            }
          }
          if (doc.confidence === 'low') lowConfidence += 1
          bytes += file.size
        }
        if (['step', 'stp', 'iges', 'igs', 'stl'].includes(doc.ext) && doc.meta) {
          const interpretation = doc.meta.interpretation
          if (!interpretation || interpretation.source === 'model') {
            doc.meta.interpretation = modelInterpretationOf(doc)
          }
        }
        if (isPcbExt(doc.ext) || isProgramExt(doc.ext)) {
          if (!doc.meta) doc.meta = {}
          doc.meta.engineering = true
        }
        docs.push(doc)
        job.done += 1
        pushLog((ocrRefresh ? 'OCR 补识别 ' : modelRefresh ? '三维几何补算 ' : (doc && cached === doc ? '复用索引 ' : '抽取完成 ')) + file.display)
        // 让出事件循环，训练进度才能被状态轮询看到
        if (job.done % 3 === 0) await new Promise((resolve) => setImmediate(resolve))
      }
      if (aiAvailable && aiModule) {
        const targets = docs.filter((doc) => options.force || !aiModule.hasFreshAnalysis(doc, aiSignature))
        if (targets.length) {
          job.phase = 'AI 内容分析'
          job.done = 0
          job.total = targets.length
          let cursor = 0
          let failures = 0
          const failedNames = []
          const worker = async () => {
            while (cursor < targets.length) {
              const index = cursor
              cursor += 1
              const doc = targets[index]
              job.current = doc.name
              try {
                const images = visionModel ? await visualAttachmentsOf(id, doc) : []
                let result
                try {
                  result = await aiModule.analyzeDocWithModel(aiModel, doc, images.length ? { model: visionModel.key, images } : {})
                } catch (error) {
                  if (!images.length) throw error
                  result = await aiModule.analyzeDocWithModel(aiModel, doc, {})
                  pushLog('图形分析失败，已回退文字分析：' + doc.name + '：' + msg(error))
                }
                aiModule.applyAiToDoc(doc, result, { signature: aiSignature })
              } catch (error) {
                failures += 1
                if (failedNames.length < 5) failedNames.push(doc.name)
                pushLog('AI 分析失败：' + doc.name + '：' + msg(error))
              }
              job.done += 1
              if (job.done % 2 === 0) pushLog('AI 分析 ' + doc.name)
              if (job.done % 3 === 0) await new Promise((resolve) => setImmediate(resolve))
            }
          }
          const workers = Math.max(1, Math.min(3, targets.length))
          await Promise.all(Array.from({ length: workers }, () => worker()))
          if (failures) {
            pushLog('AI 分析结束：成功 ' + (targets.length - failures) + ' 个，失败 ' + failures + ' 个'
              + (failedNames.length ? '（' + failedNames.join('、') + '）' : '') + '；失败文件继续使用规则抽取结果')
          } else {
            pushLog('AI 分析结束：' + targets.length + ' 个文件')
          }
        }
      }
      job.phase = '构建分段与图谱'
      job.current = ''
      job.done = files.length
      job.total = files.length
      const chunkOptions = chunkBoundsOf(dataset.config)
      const analyses = []
      for (const doc of docs) {
        const chunks = buildChunks(doc, chunkOptions)
        doc.chunks = chunks.map((chunk, index) => ({ i: index, title: chunk.title, text: chunk.text, part: chunk.part }))
        const knowledge = kg.analyzeDoc(doc)
        const offset = doc.chunks.length
        if (knowledge.chunks.length) {
          doc.chunks.push(...knowledge.chunks.map((chunk, index) => ({
            i: offset + index,
            title: chunk.title,
            text: chunk.text,
            part: chunk.part,
          })))
        }
        analyses.push(knowledge)
      }
      // DWG 没有可解析正文，但它旁边常同时躺着同名 DXF/PDF：把可解析的同名文件写进分段，
      // 这样“搜到 dwg 文件名 → 直接知道还有哪份能查正文”。
      const stemIndex = new Map()
      for (const doc of docs) {
        if (doc.ext !== 'dxf' && doc.ext !== 'pdf' && doc.ext !== 'step' && doc.ext !== 'stp') continue
        const stem = (doc.dir ? doc.dir + '/' : '') + doc.name.replace(/.[^.]+$/, '').toLowerCase()
        if (!stemIndex.has(stem)) stemIndex.set(stem, [])
        stemIndex.get(stem).push(doc)
      }
      for (const doc of docs) {
        doc.chunks = (doc.chunks || []).filter((chunk) => chunk.part !== 'related')
        if (doc.ext !== 'dwg') continue
        const stem = (doc.dir ? doc.dir + '/' : '') + doc.name.replace(/.[^.]+$/, '').toLowerCase()
        const siblings = (stemIndex.get(stem) || []).map((item) => item.path).filter((item) => item !== doc.path)
        doc.meta = doc.meta || {}
        doc.meta.related = siblings
        if (siblings.length) {
          doc.chunks.push({
            i: doc.chunks.length,
            title: doc.name + ' · 同名可解析文件',
            text: ['## 同名可解析文件', '- DWG：' + doc.path, '- 可检索正文的同名文件：' + siblings.join('、')].join('\n'),
            part: 'related',
          })
        }
      }
      // 同目录的图纸/图片/PDF 常是同一产品的零件或视图：作为候选线索单独成段，不硬塞进识别结果。
      const dirGroups = new Map()
      const previewKinds = new Set(['drawing', 'image'])
      for (const doc of docs) {
        if (!previewKinds.has(doc.kind) && doc.ext !== 'pdf') continue
        const key = doc.dir || ''
        if (!dirGroups.has(key)) dirGroups.set(key, [])
        dirGroups.get(key).push(doc)
      }
      const genericStem = /^(?:readme|index|demo|test|sample|tmp|temp|untitled|新建|未命名|说明|报告|清单|汇总|目录)$/i
      for (const doc of docs) {
        doc.chunks = (doc.chunks || []).filter((chunk) => chunk.part !== 'siblings')
        if (!previewKinds.has(doc.kind) && doc.ext !== 'pdf') continue
        if (doc.meta && doc.meta.ai && doc.meta.ai.isManufacturing === false) continue
        const siblings = (dirGroups.get(doc.dir || '') || []).filter((item) => item !== doc).slice(0, 20)
        if (!siblings.length) continue
        const names = siblings.map((item) => item.name)
        doc.chunks.push({
          i: doc.chunks.length,
          title: doc.name + ' · 同目录相关图纸',
          text: ['## 同目录相关图纸', '- 目录：' + (doc.dir || '（知识库根目录）'), '- 同目录还有：' + names.join('、'), '- 这些文件可能是同一产品的零件或不同视图，可作为“有哪些零件”的线索；不是结构装配关系。'].join('\n'),
          part: 'siblings',
        })
        if (doc.meta && doc.meta.recognition) {
          const stems = siblings
            .map((item) => item.name.replace(/\.[^.]+$/, ''))
            .filter((name) => name && name.length <= 32 && !genericStem.test(name))
          if (stems.length) doc.meta.recognition.related = Array.from(new Set(stems)).slice(0, 20)
          // 文件名看不出产品时（main/view/part 之类），用同目录文件名的公共前缀猜产品编号，如 T301-main/T301-zhoushi → T301
          const genericProduct = !doc.meta.recognition.product || /^(?:main|view|part|drawing|top|bottom|front|back|side|model|assembly|file|doc|sheet|layout|主视图|俯视图|零件图|装配图)$/i.test(doc.meta.recognition.product)
          if (genericProduct) {
            const own = doc.name.replace(/\.[^.]+$/, '')
            const tokensList = [own, ...stems].map((name) => name.split(/[-_\s]+/).filter(Boolean))
            const firstTokens = tokensList.map((tokens) => tokens[0]).filter((token) => /^[A-Za-z]{1,8}\d{1,8}$/.test(token))
            if (firstTokens.length >= 2) {
              const prefix = firstTokens[0]
              if (firstTokens.filter((token) => token === prefix).length >= 2) {
                doc.meta.recognition.product = prefix
                doc.meta.recognition.sources = Array.from(new Set([...(doc.meta.recognition.sources || []), 'siblings']))
                doc.chunks = (doc.chunks || []).filter((chunk) => chunk.part !== 'product')
                const offsets = doc.chunks.length
                recognitionChunks(doc).forEach((chunk, index) => {
                  doc.chunks.push({ i: offsets + index, title: chunk.title, text: chunk.text, part: chunk.part })
                })
              }
            }
          }
        }
      }
      job.phase = '构建图谱'
      const graph = kg.buildGraph(analyses, dataset)
      const stats = statsOfDocs(docs, { skipped, skippedReasons, skippedLarge: walked.skippedLarge })
      stats.graphNodes = graph.stats.nodes
      stats.graphEdges = graph.stats.edges
      const stored = {
        version: INDEX_VERSION,
        datasetId: id,
        roots,
        builtAt: Date.now(),
        durationMs: Date.now() - job.startedAt,
        docs,
        stats,
        graph,
      }
      writeJson(indexPath(id), stored)
      store.indexes.set(id, stored)
      store.lexical.delete(id)
      dataset.stats = stats
      dataset.builtAt = stored.builtAt
      dataset.updatedAt = nowIso()
      store.saveRegistry()
      job.phase = '完成'
      pushLog('完成：' + stats.files + ' 个文件、' + stats.chunks + ' 个分段、图谱 ' + stats.graphNodes + ' 节点 / ' + stats.graphEdges + ' 关系，用时 ' + Math.max(1, Math.round((Date.now() - job.startedAt) / 1000)) + 's')
    } catch (error) {
      job.error = msg(error)
      job.phase = '失败'
      pushLog('失败：' + job.error)
      store.lastError = job.error
    } finally {
      job.running = false
      job.finishedAt = Date.now()
    }
    return job
  }

  store.statusOf = (id) => {
    const job = store.jobs.get(id)
    const dataset = store.getDataset(id)
    const entry = store.entryOf(id)
    return {
      id,
      indexing: Boolean(job && job.running),
      done: job ? job.done : 0,
      total: job ? job.total : 0,
      current: job ? job.current : '',
      error: job ? job.error : '',
      startedAt: job ? job.startedAt : 0,
      finishedAt: job ? job.finishedAt : 0,
      stats: dataset ? dataset.stats : entry.stats,
      builtAt: dataset ? dataset.builtAt : entry.builtAt,
      running: Boolean(job && job.running),
      phase: job ? job.phase || '' : '',
      force: job ? Boolean(job.force) : false,
      logs: job ? job.logs || [] : [],
      durationMs: job && job.finishedAt ? job.finishedAt - job.startedAt : 0,
    }
  }

  store.state = () => {
    store.ensureReady()
    return {
      ok: true,
      workspace: store.wsRoot,
      storeDir: baseDir(),
      formats: {
        docs: Object.keys(DOC_FORMATS),
        drawings: Object.keys(DRAWING_FORMATS),
        images: Object.keys(IMAGE_FORMATS),
        pcb: Object.keys(PCB_FORMATS),
        plc: Object.keys(PLC_FORMATS),
        cnc: Object.keys(CNC_FORMATS),
        programs: Object.keys(PROGRAM_FORMATS),
      },
      ocr: ocrStatus(),
      preview: store.previewStatus(),
      datasets: store.registry.datasets.map((dataset) => ({
        ...dataset,
        status: {
          indexing: Boolean(store.jobs.get(dataset.id) && store.jobs.get(dataset.id).running),
          done: (store.jobs.get(dataset.id) || {}).done || 0,
          total: (store.jobs.get(dataset.id) || {}).total || 0,
          current: (store.jobs.get(dataset.id) || {}).current || '',
        },
      })),
    }
  }

  store.datasetDetail = (id) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const entry = store.entryOf(id)
    return {
      ok: true,
      dataset,
      status: store.statusOf(id),
      llm: { present: Boolean(llmOf(ctx)) },
      files: (entry.docs || []).map((doc) => {
        let abs = ''
        try { abs = store.resolveAbs(id, doc.path) } catch { abs = '' }
        return {
          path: doc.path,
          abs,
          name: doc.name,
          dir: doc.dir,
          ext: doc.ext,
          kind: doc.kind,
          size: doc.size,
          mtime: doc.mtime,
          confidence: doc.confidence,
          extractor: doc.extractor,
          note: doc.note,
          chunks: (doc.chunks || []).length,
          meta: doc.meta,
        }
      }),
      graph: entry.graph && entry.graph.stats ? entry.graph.stats : { nodes: 0, edges: 0, types: {} },
    }
  }

  store.fileDetail = (id, filePath) => {
    const entry = store.entryOf(id)
    const doc = (entry.docs || []).find((item) => item.path === filePath)
    if (!doc) throw new Error('文件不在索引中')
    let abs = ''
    try { abs = store.resolveAbs(id, doc.path) } catch { abs = '' }
    return {
      ok: true,
      file: {
        path: doc.path, abs, name: doc.name, ext: doc.ext, kind: doc.kind, size: doc.size, mtime: doc.mtime,
        confidence: doc.confidence, extractor: doc.extractor, note: doc.note, meta: doc.meta, text: doc.text,
        thumbPath: doc.kind === 'image' ? doc.path : '',
      },
      chunks: (doc.chunks || []).map((chunk, index) => ({ index, title: chunk.title, text: chunk.text, part: chunk.part })),
    }
  }

  store.graphOf = (id) => {
    const dataset = store.getDataset(id)
    if (!dataset) throw new Error('知识库不存在')
    const entry = store.entryOf(id)
    const graph = entry.graph && Array.isArray(entry.graph.nodes)
      ? entry.graph
      : { version: kg.KG_VERSION, generatedAt: '', nodes: [], edges: [], stats: { nodes: 0, edges: 0, types: {} } }
    return { ok: true, dataset: { id: dataset.id, name: dataset.name }, builtAt: entry.builtAt || 0, graph }
  }

  const emptySearch = (query, checked) => ({ ok: true, query, hits: [], took: 0, checked, terms: [] })

  /** 命中对象：分段命中与文件名命中共用同一套字段，渲染层不用区分数据结构。 */
  const makeHit = (chunk, dataset, match, similarity, snippet) => ({
    id: chunk.id,
    datasetId: dataset.id,
    datasetName: dataset.name,
    path: chunk.path,
    name: chunk.name,
    ext: chunk.ext,
    kind: chunk.kind,
    title: chunk.title,
    index: chunk.index,
    part: chunk.part,
    confidence: chunk.confidence,
    match,
    text: String(chunk.text || '').slice(0, 1200),
    snippet: snippet === undefined ? String(chunk.text || '').slice(0, 260) : snippet,
    score: Math.round(similarity * 100) / 100,
    similarity,
    relative: 0,
  })

  /**
   * 检索：BM25 正文命中 + 文件名命中。
   * 文件名单独走一路“归一化匹配”（忽略大小写、全角/半角与 _ - 空格等分隔符），
   * 因此即使名字被分词器拆得七零八落、或文件是图片/DWG 这种没有正文的条目，也能按名称找到。
   */
  store.search = ({ ids, query, topK, kind, threshold, datasetId }) => {
    store.ensureReady()
    const started = Date.now()
    const q = String(query || '').trim()
    const targetIds = Array.isArray(ids) && ids.length ? ids : datasetId ? [datasetId] : store.registry.datasets.map((item) => item.id)
    if (!q) return emptySearch(q, targetIds.length)
    const terms = uniqueTokens(q)
    const rawLower = q.toLowerCase()
    const normalizedQuery = normalizeName(q)
    const k1 = 1.2
    const b = 0.75
    const limit = Math.max(1, Math.min(50, Number(topK) || 8))
    const collected = []
    const fileHits = []
    for (const id of targetIds) {
      const dataset = store.getDataset(id)
      if (!dataset) continue
      const lexical = store.lexicalOf(id)
      if (!lexical.chunks.length) continue
      const { postings, lengths, avgLength, chunks } = lexical
      const N = chunks.length
      const docMap = new Map()
      for (const chunk of chunks) {
        let doc = docMap.get(chunk.path)
        if (!doc) {
          const tokens = new Set(tokenize(chunk.name + ' ' + chunk.path))
          doc = {
            path: chunk.path,
            name: chunk.name,
            ext: chunk.ext,
            kind: chunk.kind,
            confidence: chunk.confidence,
            nameLower: (chunk.name + ' ' + chunk.path).toLowerCase(),
            nameNormalized: normalizeName(chunk.name + ' ' + chunk.path),
            tokens,
          }
          docMap.set(chunk.path, doc)
        }
      }
      const scores = new Map()
      for (const term of terms) {
        const list = postings.get(term)
        if (!list) continue
        const idf = Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5))
        for (const [ref, tf] of list) {
          const norm = 1 - b + (b * lengths[ref]) / (avgLength || 1)
          const score = idf * ((tf * (k1 + 1)) / (tf + k1 * norm))
          scores.set(ref, (scores.get(ref) || 0) + score)
        }
      }
      for (const [ref, score] of scores) {
        const chunk = chunks[ref]
        if (kind && kind !== 'all' && chunk.kind !== kind) continue
        const doc = docMap.get(chunk.path)
        let value = score
        const hayLower = (chunk.title + ' ' + chunk.name + ' ' + chunk.path).toLowerCase()
        if (rawLower.length >= 2) {
          if (doc.nameLower.includes(rawLower)) value += 3.2
          else if (hayLower.includes(rawLower)) value += 1.6
        }
        if (normalizedQuery.length >= 2 && doc.nameNormalized.includes(normalizedQuery)) value += 2.6
        if (terms.length && doc.tokens.size) {
          let matched = 0
          for (const term of terms) if (doc.tokens.has(term)) matched += 1
          const coverage = matched / terms.length
          if (coverage > 0) value += 2.2 * coverage
        }
        collected.push({ chunk, dataset, doc, score: value })
      }
      for (const doc of docMap.values()) {
        if (kind && kind !== 'all' && doc.kind !== kind) continue
        const strong = (rawLower.length >= 2 && doc.nameLower.includes(rawLower)) ||
          (normalizedQuery.length >= 2 && doc.nameNormalized.includes(normalizedQuery))
        let coverage = 0
        if (terms.length) {
          let matched = 0
          for (const term of terms) if (doc.tokens.has(term)) matched += 1
          coverage = matched / terms.length
        }
        const allTerms = terms.length > 0 && coverage === 1
        if (!strong && !allTerms) continue
        const matchedChunk = chunks.find((chunk) => chunk.path === doc.path && (chunk.part === 'overview' || chunk.part === 'image' || chunk.part === 'title')) ||
          chunks.find((chunk) => chunk.path === doc.path)
        if (!matchedChunk) continue
        fileHits.push({ chunk: matchedChunk, dataset, doc, strong, coverage })
      }
    }
    collected.sort((a, b2) => b2.score - a.score)
    fileHits.sort((a, b2) => (Number(b2.strong) - Number(a.strong)) || (b2.coverage - a.coverage) || (a.doc.path.length - b2.doc.path.length))
    const hits = []
    const used = new Set()
    const maxFileHits = Math.min(limit, 5)
    for (const item of fileHits.slice(0, maxFileHits)) {
      const similarity = item.strong ? Math.max(82, 98 - hits.length * 2) : Math.max(70, 90 - hits.length * 3)
      if (threshold && similarity < Number(threshold)) continue
      used.add(item.chunk.id)
      const snippet = '文件名命中：' + item.doc.path + '\n' + String(item.chunk.text || '').slice(0, 220)
      hits.push(makeHit(item.chunk, item.dataset, 'filename', similarity, snippet))
    }
    for (const item of collected) {
      if (hits.length >= limit) break
      if (used.has(item.chunk.id)) continue
      const similarity = similarityOf(item.score)
      if (threshold && similarity < Number(threshold)) continue
      used.add(item.chunk.id)
      hits.push(makeHit(item.chunk, item.dataset, 'content', similarity, makeSnippet(String(item.chunk.text || ''), terms.length ? terms : [rawLower])))
    }
    const maxSimilarity = hits.reduce((max, hit) => Math.max(max, hit.similarity), 0)
    if (maxSimilarity > 0) {
      for (const hit of hits) hit.relative = Math.round((hit.similarity / maxSimilarity) * 100)
    }
    return {
      ok: true,
      query: q,
      hits,
      took: Date.now() - started,
      checked: targetIds.length,
      terms: terms.slice(0, 24),
      filenameMatches: fileHits.length,
    }
  }

  /** 按文件名/路径查“库里有哪些文件”，不查正文；给 Agent 找图纸、核对在不在库用。 */
  store.findFiles = ({ ids, query, kind, limit } = {}) => {
    store.ensureReady()
    const q = String(query || '').trim()
    const targetIds = Array.isArray(ids) && ids.length ? ids : store.registry.datasets.map((item) => item.id)
    const rawLower = q.toLowerCase()
    const normalizedQuery = normalizeName(q)
    const terms = uniqueTokens(q)
    const max = Math.max(1, Math.min(80, Number(limit) || 20))
    const files = []
    for (const id of targetIds) {
      const dataset = store.getDataset(id)
      if (!dataset) continue
      const entry = store.entryOf(id)
      const docs = entry.docs || []
      for (const doc of docs) {
        if (kind && kind !== 'all' && doc.kind !== kind) continue
        const hayLower = (doc.name + ' ' + doc.path).toLowerCase()
        const hayNormalized = normalizeName(doc.name + ' ' + doc.path)
        let score = 0
        if (rawLower && hayLower.includes(rawLower)) score = Math.max(score, doc.name.toLowerCase() === rawLower ? 4 : doc.name.toLowerCase().startsWith(rawLower) ? 3 : 2)
        if (normalizedQuery.length >= 2 && hayNormalized.includes(normalizedQuery)) {
          const nameNormalized = normalizeName(doc.name)
          score = Math.max(score, normalizedQuery === nameNormalized ? 4 : nameNormalized.startsWith(normalizedQuery) ? 3 : 2)
        }
        if (!score && terms.length) {
          const hayTokens = new Set(tokenize(doc.name + ' ' + doc.path))
          let matched = 0
          for (const term of terms) if (hayTokens.has(term)) matched += 1
          if (matched === terms.length) score = 2
          else if (matched > 0) score = 1
        }
        if (!score) continue
        files.push({
          datasetId: dataset.id,
          datasetName: dataset.name,
          path: doc.path,
          name: doc.name,
          dir: doc.dir || '',
          ext: doc.ext,
          kind: doc.kind,
          size: doc.size || 0,
          confidence: doc.confidence || 'medium',
          chunks: (doc.chunks || []).length,
          note: doc.note || '',
          score,
        })
      }
    }
    files.sort((a, b2) => b2.score - a.score || a.name.localeCompare(b2.name, 'zh'))
    return { ok: true, query: q, total: files.length, files: files.slice(0, max), checked: targetIds.length }
  }

  store.chat = async ({ id, messages, ids, topK }) => {
    store.ensureReady()
    const history = Array.isArray(messages) ? messages.filter((item) => item && typeof item.content === 'string') : []
    const lastUser = [...history].reverse().find((item) => item.role === 'user')
    const question = lastUser ? lastUser.content.trim() : ''
    if (!question) throw new Error('缺少提问内容')
    const dataset = id ? store.getDataset(id) : null
    const found = store.search({
      ids: Array.isArray(ids) && ids.length ? ids : id ? [id] : undefined,
      query: question,
      topK: Math.max(2, Math.min(12, Number(topK) || 6)),
    })
    const citations = found.hits.map((hit, index) => ({
      n: index + 1,
      datasetId: hit.datasetId,
      datasetName: hit.datasetName,
      path: hit.path,
      name: hit.name,
      kind: hit.kind,
      index: hit.index,
      similarity: hit.similarity,
      snippet: hit.snippet,
      text: hit.text,
    }))
    const model = llmOf(ctx)
    const base = { ok: true, question, citations, dataset: dataset ? { id: dataset.id, name: dataset.name } : null }
    if (!model) return { ...base, answer: null, reason: 'no-llm', message: '宿主没有提供模型服务，只返回检索到的资料片段' }
    let available = true
    try {
      if (typeof model.available === 'function') available = await model.available()
    } catch {
      available = false
    }
    if (!available) return { ...base, answer: null, reason: 'no-llm', message: '尚未配置可用的模型（登录或填写 API Key 后可用）' }
    // 检索不到资料也要交给模型：寒暄、能力介绍、用法这类问题本来就不该有片段。
    // 只有确实没有模型时才退回固定文案（下面 no-llm 分支）。
    const context = citations.length
      ? citations
          .map((item) => '[' + item.n + '] 来源：' + item.path + '（分段 ' + (item.index + 1) + '）\n' + item.text)
          .join('\n\n')
      : '（这次没有检索到资料片段）'
    const dialog = history
      .slice(-6)
      .map((item) => (item.role === 'user' ? '用户：' : '助手：') + item.content.slice(0, 800))
      .join('\n')
    const system = [
      '你是制造企业的工艺与图纸知识库助手，读者是结构与工艺工程师。',
      '有资料片段时：只依据片段回答，片段里没有的结论要明确说“资料里没有”，不要凭经验编造数值。',
      '没有资料片段时：寒暄、能力介绍、这个知识库怎么用这类通用问题可以直接回答；但涉及具体工艺数据（板厚、折弯半径、公差、材料、表面处理、检验要求）时，要说明知识库里没有相关资料，不要编造。',
      '涉及数值时原样引用资料中的数值与单位；引用资料时在句末标注 [n]，n 对应片段编号。',
      '回答用简体中文，简洁、分点，可以使用 Markdown（标题、列表、表格、加粗）。',
    ].join('\n')
    const prompt = ['已知资料片段：', '', context, '', '最近对话：', dialog || '（无）', '', '问题：' + question].join('\n')
    try {
      const answer = await model.complete({ system, prompt, temperature: 0.2 })
      const text = String(answer || '').trim()
      return { ...base, answer: text || '模型没有返回内容。', reason: text ? 'ok' : 'empty' }
    } catch (error) {
      return { ...base, answer: null, reason: 'llm-error', message: '模型调用失败：' + msg(error) }
    }
  }

  store.browse = (dir) => {
    store.ensureReady()
    const target = normalizeRootInput(dir) || store.wsRoot
    if (!isDir(target)) throw new Error('目录不存在：' + target)
    let entries = []
    try { entries = fs.readdirSync(target, { withFileTypes: true }) } catch (error) { throw new Error('无法读取目录：' + msg(error)) }
    const items = []
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const abs = path.join(target, entry.name)
      const lower = entry.name.toLowerCase()
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(lower)) continue
        let count = 0
        try { count = fs.readdirSync(abs).length } catch { count = 0 }
        items.push({ name: entry.name, path: abs, type: 'dir', items: count })
      } else {
        const ext = path.extname(entry.name).slice(1).toLowerCase()
        if (!isSupportedExt(ext)) continue
        let size = 0
        try { size = fs.statSync(abs).size } catch { size = 0 }
        items.push({ name: entry.name, path: abs, type: 'file', size, ext, kind: KIND_OF(ext) })
      }
    }
    items.sort((a, b2) => (a.type === b2.type ? a.name.localeCompare(b2.name, 'zh') : a.type === 'dir' ? -1 : 1))
    const parent = path.dirname(target)
    return {
      ok: true,
      dir: target,
      parent: parent === target ? '' : parent,
      home: store.wsRoot,
      items,
      indexable: items.filter((item) => item.type === 'dir' || item.kind).length,
    }
  }

  return store
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 2 * 1024 * 1024) { raw = ''; try { req.destroy() } catch {} }
    })
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}) } catch { resolve({}) } })
    req.on('error', () => resolve({}))
  })
}

function createApi(store) {
  const json = (res, status, payload) => {
    const body = JSON.stringify(payload)
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(body)
  }
  return async (req, res, kind) => {
    const url = new URL(req.url, 'http://127.0.0.1')
    const query = url.searchParams
    const body = req.method === 'POST' ? await readBody(req) : {}
    try {
      if (kind === 'thumb') {
        try {
          const file = store.thumbFile(query.get('dataset') || '', query.get('path') || '')
          res.writeHead(200, { 'content-type': file.mime, 'content-length': file.buffer.length, 'cache-control': 'private, max-age=300' })
          res.end(file.buffer)
        } catch (error) {
          res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
          res.end(msg(error))
        }
        return undefined
      }
      if (kind === 'preview') {
        try {
          const result = await store.previewOf(query.get('dataset') || '', query.get('path') || '')
          const body = Buffer.isBuffer(result.body) ? result.body : Buffer.from(String(result.body || ''))
          res.writeHead(200, {
            'content-type': result.contentType,
            'content-length': body.length,
            'cache-control': 'private, max-age=600',
            'x-kb-preview-kind': String(result.kind || ''),
            'x-kb-preview-note': encodeURIComponent(String(result.note || '')),
          })
          res.end(body)
        } catch (error) {
          res.writeHead(404, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
          res.end(JSON.stringify({ ok: false, error: msg(error) }))
        }
        return undefined
      }
      if (kind === 'state') return json(res, 200, store.state())
      if (kind === 'browse') return json(res, 200, store.browse(query.get('path') || ''))
      if (kind === 'dataset') return json(res, 200, store.datasetDetail(query.get('id') || ''))
      if (kind === 'status') return json(res, 200, { ok: true, ...store.statusOf(query.get('id') || '') })
      if (kind === 'file') return json(res, 200, store.fileDetail(query.get('dataset') || '', query.get('path') || ''))
      if (kind === 'graph') return json(res, 200, store.graphOf(query.get('id') || ''))
      if (kind === 'search') return json(res, 200, store.search(body))
      if (kind === 'chat') return json(res, 200, await store.chat(body))
      if (kind === 'create') return json(res, 200, { ok: true, dataset: store.createDataset(body) })
      if (kind === 'update') return json(res, 200, { ok: true, dataset: store.updateDataset(body.id, body) })
      if (kind === 'delete') return json(res, 200, { ok: true, deleted: store.deleteDataset(body.id) })
      if (kind === 'removeFiles') return json(res, 200, { ok: true, ...store.removeFiles(body.id, body.paths) })
      if (kind === 'renameFile') return json(res, 200, store.renameFile(body.id, body.path, body.name))
      if (kind === 'groups') return json(res, 200, store.groups(query.get('id') || ''))
      if (kind === 'llm') return json(res, 200, await store.llmStatus())
      if (kind === 'createGroup') return json(res, 200, store.createGroup(body.id, body.parent, body.name))
      if (kind === 'scan') {
        const dataset = store.getDataset(body.id)
        if (!dataset) throw new Error('知识库不存在')
        // 后台训练：立即返回，前端轮询 status
        store.scan(body.id, { force: Boolean(body.force) }).catch(() => {})
        return json(res, 200, { ok: true, started: true, status: store.statusOf(body.id) })
      }
      if (kind === 'ping') {
        res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' })
        res.end('window.__PLANB_KB_BOOT__=Date.now();')
        return undefined
      }
      return json(res, 404, { ok: false, error: 'unknown route' })
    } catch (error) {
      return json(res, 400, { ok: false, error: msg(error) })
    }
  }
}

function registerTools(ctx, store) {
  if (!ctx.tools || typeof ctx.tools.register !== 'function') return () => {}
  const disposers = []
  const push = (tool) => {
    // 单个工具注册失败不影响其余工具。
    try { disposers.push(ctx.tools.register(tool)) } catch {}
  }

  push({
    name: 'kb_datasets',
    description: '列出知识库（数据集）及其文件数、分段数、上次训练时间。回答“有哪几个知识库/索引了哪些东西”时先用它。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    async execute(_args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const state = store.state()
      if (!state.datasets.length) return '当前没有知识库。'
      const lines = state.datasets.map((item, index) => {
        const stats = item.stats || {}
        const skipped = stats.skipped ? '，跳过 ' + stats.skipped : ''
        return (index + 1) + '. ' + item.name + '（id: ' + item.id + '）— 文件 ' + (stats.files || 0) + '，文档 ' + (stats.docs || 0) + '，图纸 ' + (stats.drawings || 0) + '，分段 ' + (stats.chunks || 0) + skipped
      })
      return '工作区：' + state.workspace + '\n' + lines.join('\n')
    },
  })

  push({
    name: 'kb_search',
    description: '在知识库（工艺文档 + 图纸工程文件）里检索：既命中正文分段，也按文件名命中（图纸、DWG、图片都能按名称找到）。查板厚、材料、公差、图层名、图纸文字、某张图纸在不在库都用它。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '检索词，可以是文件名、中文短语、料号、材料、板厚、图层名' },
        dataset: { type: 'string', description: '限定知识库 id（可选）' },
        kind: { type: 'string', enum: ['all', 'doc', 'drawing', 'image'], description: '限定文档/图纸/图片' },
        topK: { type: 'number', description: '返回条数，默认 6' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const result = store.search({
        query: args.query,
        datasetId: args.dataset,
        kind: args.kind && args.kind !== 'all' ? args.kind : undefined,
        topK: args.topK || 6,
      })
      if (!result.hits.length) return '知识库里没有命中「' + args.query + '」的资料。可以再用 kb_files 按文件名确认这个文件是否已入索引。'
      return result.hits.map((hit, index) => {
        const mark = hit.match === 'filename' ? '[文件名] ' : ''
        return (index + 1) + '. ' + mark + '[' + hit.datasetName + '] ' + hit.path + '（分段 ' + (hit.index + 1) + '，相关度 ' + hit.similarity + '%）\n' + hit.snippet
      }).join('\n\n')
    },
  })

  push({
    name: 'kb_files',
    description: '按文件名/路径查知识库里已经索引的文件清单（不查正文），返回文件路径、类型、分段数与抽取置信度。找“某张图纸在不在库、索引到没有、路径是什么”时用它；没有正文的图片/DWG 也在这里。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '文件名或路径关键词，支持部分匹配（如 T301、顶盖、cnc_input）' },
        dataset: { type: 'string', description: '限定知识库 id（可选）' },
        kind: { type: 'string', enum: ['all', 'doc', 'drawing', 'image'], description: '限定文档/图纸/图片' },
        limit: { type: 'number', description: '最多返回文件数，默认 20，最大 80' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const result = store.findFiles({
        ids: args.dataset ? [args.dataset] : undefined,
        query: args.query,
        kind: args.kind && args.kind !== 'all' ? args.kind : undefined,
        limit: args.limit || 20,
      })
      if (!result.files.length) return '知识库里没有文件名匹配「' + args.query + '」的文件。文件可能还没训练入索引，或超过单文件大小上限被跳过。'
      const header = '匹配到 ' + result.total + ' 个文件（显示前 ' + result.files.length + ' 个）：'
      const lines = result.files.map((file, index) => {
        const kind = file.kind === 'drawing' ? '图纸' : file.kind === 'image' ? '图片' : '文档'
        const size = file.size ? '，' + Math.max(1, Math.round(file.size / 1024)) + ' KB' : ''
        const note = file.note ? '，' + file.note : ''
        return (index + 1) + '. [' + kind + '] ' + file.path + '（分段 ' + file.chunks + size + '，置信度 ' + file.confidence + note + '）'
      })
      return header + '\n' + lines.join('\n')
    },
  })

  push({
    name: 'kb_ingest',
    description: '对知识库重新建索引（增量）。改了目录里的文档或图纸后调用它，然后才能检索到新内容。',
    parameters: {
      type: 'object',
      properties: {
        dataset: { type: 'string', description: '知识库 id，缺省用第一个' },
        force: { type: 'boolean', description: 'true 时忽略缓存全量重抽' },
      },
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const state = store.state()
      const target = args.dataset ? store.getDataset(args.dataset) : store.registry.datasets[0]
      if (!target) return '没有可用的知识库。'
      const job = await store.scan(target.id, { force: Boolean(args.force) })
      if (job.error) return '训练失败：' + job.error
      const stats = store.getDataset(target.id).stats
      return '知识库「' + target.name + '」已训练：文件 ' + stats.files + '，分段 ' + stats.chunks + '，用时 ' + Math.max(1, Math.round((job.finishedAt - job.startedAt) / 1000)) + 's。'
    },
  })

  push({
    name: 'kb_graph',
    description: '读取知识库图谱：按关键词查产品、零件、材料、工艺、制造特征节点及其关系。回答“这个产品有哪些零件/哪些零件用 M4/走什么工艺”时先用它。',
    parameters: {
      type: 'object',
      properties: {
        dataset: { type: 'string', description: '限定知识库 id（可选）' },
        query: { type: 'string', description: '关键词，例如零件名、料号、材料或工序（可选）' },
        limit: { type: 'number', description: '最多返回节点数，默认 30，最大 80' },
      },
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const targetId = args.dataset || (store.registry.datasets[0] && store.registry.datasets[0].id)
      if (!targetId) return '当前没有知识库。'
      const graph = store.graphOf(targetId).graph
      if (!graph.nodes.length) return '图谱为空：先在「知识库 → 训练」里重建索引。'
      const keyword = String(args.query || '').trim().toLowerCase()
      const limit = Math.max(1, Math.min(80, Number(args.limit) || 30))
      const matched = keyword
        ? graph.nodes.filter((node) => (node.label + ' ' + JSON.stringify(node.props || '')).toLowerCase().includes(keyword))
        : graph.nodes
      if (!matched.length) return '图谱里没有匹配「' + keyword + '」的节点。'
      const selected = matched.slice(0, limit)
      const ids = new Set(selected.map((node) => node.id))
      const byId = new Map(graph.nodes.map((node) => [node.id, node]))
      const edges = graph.edges.filter((edge) => ids.has(edge.source) || ids.has(edge.target)).slice(0, limit * 3)
      const lines = ['图谱：' + graph.stats.nodes + ' 节点 / ' + graph.stats.edges + ' 关系；匹配 ' + matched.length + ' 个节点。', '']
      for (const node of selected) {
        const props = node.props || {}
        const detail = [props.partNo && '料号 ' + props.partNo, props.material && '材料 ' + props.material, props.equipment && '设备 ' + props.equipment, props.qty && '数量 ' + props.qty].filter(Boolean).join('；')
        lines.push('- [' + (node.type || 'node') + '] ' + node.label + (detail ? '（' + detail + '）' : ''))
      }
      if (edges.length) {
        lines.push('', '关系：')
        for (const edge of edges.slice(0, limit * 2)) {
          const from = byId.get(edge.source)
          const to = byId.get(edge.target)
          if (!from || !to) continue
          lines.push('- ' + from.label + ' --' + (edge.label || edge.type) + '--> ' + to.label)
        }
      }
      return lines.join('\n')
    },
  })

  push({
    name: 'kb_ask',
    description: '基于知识库做 RAG 问答：先检索再让模型回答，回答带 [n] 引用。适合“这个零件用什么材料/板厚”这类需要综合多份资料的问题。',
    parameters: {
      type: 'object',
      properties: {
        question: { type: 'string', description: '问题' },
        dataset: { type: 'string', description: '限定知识库 id（可选）' },
      },
      required: ['question'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      store.ensureReady(runCtx && runCtx.workspacePath)
      const result = await store.chat({ id: args.dataset, messages: [{ role: 'user', content: args.question }] })
      if (!result.answer) {
        const reason = result.message || '模型不可用'
        const cites = (result.citations || []).slice(0, 4).map((item, index) => '[' + (index + 1) + '] ' + item.path + '\n' + item.snippet).join('\n\n')
        return reason + '\n\n检索到的资料：\n' + (cites || '（无）')
      }
      return result.answer
    },
  })

  return () => { for (const dispose of disposers) { try { if (typeof dispose === 'function') dispose() } catch {} } }
}

function cloudServices(ctx) {
  const disposers = []
  const store = createStore(ctx)
  try { store.ensureReady() } catch (error) { store.lastError = msg(error) }

  if (ctx.webServer && typeof ctx.webServer.register === 'function') {
    const handle = createApi(store)
    const routes = {
      '/kb/api/state': 'state',
      '/kb/api/browse': 'browse',
      '/kb/api/dataset': 'dataset',
      '/kb/api/status': 'status',
      '/kb/api/file': 'file',
      '/kb/api/graph': 'graph',
      '/kb/api/search': 'search',
      '/kb/api/chat': 'chat',
      '/kb/api/dataset/create': 'create',
      '/kb/api/dataset/update': 'update',
      '/kb/api/dataset/delete': 'delete',
      '/kb/api/files/remove': 'removeFiles',
      '/kb/api/files/rename': 'renameFile',
      '/kb/api/thumb': 'thumb',
      '/kb/api/preview': 'preview',
      '/kb/api/llm': 'llm',
      '/kb/api/groups': 'groups',
      '/kb/api/groups/create': 'createGroup',
      '/kb/api/scan': 'scan',
      '/kb/api/ping.js': 'ping',
    }
    for (const [routePath, kind] of Object.entries(routes)) {
      try {
        disposers.push(ctx.webServer.register({
          kind: 'exact',
          path: routePath,
          handler: (req, res) => handle(req, res, kind),
        }))
      } catch (error) {
        store.lastError = store.lastError || msg(error)
      }
    }
    // 渲染层要拿到 loopback 映射，就得让宿主在 index.html 里注入一个脚本
    if (typeof ctx.webServer.tapIndex === 'function') {
      try {
        disposers.push(ctx.webServer.tapIndex((html) => {
          if (String(html).includes('/kb/api/ping.js')) return html
          const tag = '<script src="/kb/api/ping.js"></script>'
          return String(html).includes('</body>') ? String(html).replace('</body>', tag + '</body>') : String(html) + tag
        }))
      } catch (error) {
        store.lastError = store.lastError || msg(error)
      }
    }
  }

  disposers.push(registerTools(ctx, store))

  // 首次激活 / 抽取器或索引结构升级后，后台补一次增量训练，页面上不会看到空库或旧格式分段
  const staleDatasets = (store.registry && store.registry.datasets ? store.registry.datasets : []).filter((dataset) => {
    if (!dataset.builtAt) return true
    const stored = store.readIndex(dataset.id)
    if (!stored.version || stored.version < INDEX_VERSION) return true
    return (stored.docs || []).some((doc) => doc.extractVersion !== EXTRACT_VERSION)
  })
  if (staleDatasets.length) {
    // 串行跑，避免大库同时抽取把主进程内存顶满
    ;(async () => {
      for (const dataset of staleDatasets) {
        try { await store.scan(dataset.id, {}) } catch {}
      }
    })()
  }

  return {
    store,
    dispose() {
      for (const dispose of disposers) {
        try { if (typeof dispose === 'function') dispose() } catch {}
      }
    },
  }
}

function apply(ctx) {
  const services = cloudServices(ctx)
  return () => services.dispose()
}

module.exports = { apply, createStore, createApi, registerTools, resolveWorkspaceRoot, walkRoots, tokenize, normalizeName, extractFile, extractDxf, extractPdf, extractStep, buildChunks, parseDelimitedRows }
module.exports.default = { apply }
