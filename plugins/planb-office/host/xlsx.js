'use strict'

/**
 * Excel（.xlsx）生成与读取。
 *
 * 生成端使用 inlineStr 而不是 sharedStrings：部件更少、写一次不用回填索引；
 * 公式只写 `<f>`，由 workbook 的 fullCalcOnLoad 让 Excel/WPS 打开时重算。
 * 读取端兼容 sharedStrings、inlineStr、布尔与公式串，够用于“生成后自检”和读外部表。
 */

const {
  DECL,
  REL,
  CT,
  escapeXml,
  relationshipsXml,
  buildPackage,
  rootRelsXml,
  docPropsParts,
} = require('./package')
const { parseXml, childrenNamed, childNamed, attrOf, textOf } = require('./xml')
const { readZip } = require('./zip')

const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const MAX_READ_CELLS = 200000
const MAX_READ_ROWS = 20000

function columnName(index) {
  let value = index + 1
  let out = ''
  while (value > 0) {
    const modulo = (value - 1) % 26
    out = String.fromCharCode(65 + modulo) + out
    value = Math.floor((value - modulo) / 26)
  }
  return out
}

function sheetName(raw, used) {
  let name = String(raw || 'Sheet').replace(/[\[\]:*?/\\]/g, '_').trim().slice(0, 31)
  if (!name) name = 'Sheet'
  let candidate = name
  let suffix = 2
  while (used.has(candidate.toLowerCase())) {
    const tail = '(' + suffix + ')'
    candidate = name.slice(0, 31 - tail.length) + tail
    suffix += 1
  }
  used.add(candidate.toLowerCase())
  return candidate
}

function stylesXml(formats, font) {
  const numFmts = formats.map((format, index) => (
    '<numFmt numFmtId="' + (164 + index) + '" formatCode="' + escapeXml(format) + '"/>'
  )).join('')
  const fontName = escapeXml(font || 'Microsoft YaHei')
  const fonts = '<fonts count="3">'
    + '<font><sz val="11"/><color rgb="FF1F2937"/><name val="' + fontName + '"/><family val="2"/></font>'
    + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="' + fontName + '"/><family val="2"/></font>'
    + '<font><b/><sz val="14"/><color rgb="FF0B1526"/><name val="' + fontName + '"/><family val="2"/></font>'
    + '</fonts>'
  const fills = '<fills count="4">'
    + '<fill><patternFill patternType="none"/></fill>'
    + '<fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF2F6FED"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF1FB"/><bgColor indexed="64"/></patternFill></fill>'
    + '</fills>'
  const thin = '<border><left style="thin"><color rgb="FFC9D3E0"/></left><right style="thin"><color rgb="FFC9D3E0"/></right>'
    + '<top style="thin"><color rgb="FFC9D3E0"/></top><bottom style="thin"><color rgb="FFC9D3E0"/></bottom><diagonal/></border>'
  const borders = '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + thin + '</borders>'
  const cellXfs = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>',
  ]
  formats.forEach((format, index) => {
    cellXfs.push('<xf numFmtId="' + (164 + index) + '" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>')
  })
  return DECL + '<styleSheet xmlns="' + SHEET_NS + '">'
    + (numFmts ? '<numFmts count="' + formats.length + '">' + numFmts + '</numFmts>' : '')
    + fonts + fills + borders
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="' + cellXfs.length + '">' + cellXfs.join('') + '</cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '<dxfs count="0"/>'
    + '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>'
    + '</styleSheet>'
}

function cellXml(reference, value, style) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number' && Number.isFinite(value)) {
    return '<c r="' + reference + '" s="' + style + '"><v>' + value + '</v></c>'
  }
  if (typeof value === 'boolean') {
    return '<c r="' + reference + '" s="' + style + '" t="b"><v>' + (value ? 1 : 0) + '</v></c>'
  }
  const text = String(value)
  if (text.startsWith('=') && text.length > 1) {
    return '<c r="' + reference + '" s="' + style + '"><f>' + escapeXml(text.slice(1)) + '</f></c>'
  }
  return '<c r="' + reference + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + escapeXml(text) + '</t></is></c>'
}

function normalizeSheet(sheet) {
  const headers = Array.isArray(sheet.headers) ? sheet.headers : []
  const rows = Array.isArray(sheet.rows) ? sheet.rows : []
  const columnCount = rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), Math.max(headers.length, Array.isArray(sheet.widths) ? sheet.widths.length : 0, 1))
  const widths = Array.isArray(sheet.widths) ? sheet.widths : []
  const formats = Array.isArray(sheet.formats) ? sheet.formats : []
  return { headers, rows, columnCount, widths, formats }
}

function sheetXml(sheet, index, selected, formats) {
  const { headers, rows, columnCount, widths } = normalizeSheet(sheet)
  const hasTitle = Boolean(sheet.title)
  const headerRow = hasTitle ? 2 : 1
  const firstDataRow = headers.length ? headerRow + 1 : headerRow
  const titleMerged = hasTitle && columnCount > 1
  const allRows = []
  if (hasTitle) allRows.push([sheet.title])
  if (headers.length) allRows.push(headers.slice(0, columnCount))
  for (const row of rows) allRows.push(Array.isArray(row) ? row : [])
  const rowCount = allRows.length
  const lastColumn = columnName(columnCount - 1)
  const dimension = 'A1:' + lastColumn + Math.max(1, rowCount)

  const sheetFormats = Array.isArray(sheet.formats) ? sheet.formats : []
  const styleFor = (columnIndex) => {
    const format = typeof sheetFormats[columnIndex] === 'string' ? sheetFormats[columnIndex].trim() : ''
    if (format) {
      const formatIndex = formats.indexOf(format)
      if (formatIndex >= 0) return 4 + formatIndex
    }
    return 3
  }

  const sheetRows = allRows.map((row, rowIndex) => {
    const rowNumber = rowIndex + 1
    const cells = []
    for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
      const value = Array.isArray(row) ? row[columnIndex] : columnIndex === 0 ? row : undefined
      const reference = columnName(columnIndex) + rowNumber
      let style = 3
      if (hasTitle && rowIndex === 0) style = 1
      else if (headers.length && rowIndex === headerRow - 1) style = 2
      else style = styleFor(columnIndex)
      const xml = cellXml(reference, value, style)
      if (xml) cells.push(xml)
    }
    const height = hasTitle && rowIndex === 0 ? ' ht="28" customHeight="1"' : headers.length && rowIndex === headerRow - 1 ? ' ht="22" customHeight="1"' : ''
    return '<row r="' + rowNumber + '"' + height + '>' + cells.join('') + '</row>'
  }).join('')

  const cols = columnCount
    ? '<cols>' + Array.from({ length: columnCount }, (_, columnIndex) => {
      const width = Number(widths[columnIndex]) > 0 ? Number(widths[columnIndex]) : 12
      return '<col min="' + (columnIndex + 1) + '" max="' + (columnIndex + 1) + '" width="' + width + '" customWidth="1"/>'
    }).join('') + '</cols>'
    : ''

  const freeze = sheet.freezeHeader !== false && headers.length > 0
  const pane = freeze
    ? '<pane ySplit="' + headerRow + '" topLeftCell="A' + (headerRow + 1) + '" activePane="bottomLeft" state="frozen"/>'
      + '<selection pane="bottomLeft" activeCell="A' + (headerRow + 1) + '" sqref="A' + (headerRow + 1) + '"/>'
    : '<selection activeCell="A1" sqref="A1"/>'
  const sheetView = '<sheetViews><sheetView' + (selected ? ' tabSelected="1"' : '') + ' workbookViewId="0">' + pane + '</sheetView></sheetViews>'

  const lastRowNumber = Math.max(headerRow, rowCount)
  const filter = headers.length && sheet.autoFilter !== false && rows.length > 0
    ? '<autoFilter ref="A' + headerRow + ':' + lastColumn + lastRowNumber + '"/>'
    : ''
  const merges = []
  if (titleMerged) merges.push('A1:' + lastColumn + '1')
  if (Array.isArray(sheet.merges)) {
    for (const range of sheet.merges) {
      if (typeof range === 'string' && /^[A-Z]+\d+(:[A-Z]+\d+)?$/.test(range.trim())) merges.push(range.trim().toUpperCase())
    }
  }
  const mergeXml = merges.length
    ? '<mergeCells count="' + merges.length + '">' + merges.map((range) => '<mergeCell ref="' + range + '"/>').join('') + '</mergeCells>'
    : ''

  return {
    xml: DECL + '<worksheet xmlns="' + SHEET_NS + '" xmlns:r="' + R_NS + '">'
      + '<dimension ref="' + dimension + '"/>'
      + sheetView
      + '<sheetFormatPr defaultRowHeight="18"/>'
      + cols
      + '<sheetData>' + sheetRows + '</sheetData>'
      + filter
      + mergeXml
      + '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'
      + '</worksheet>',
    rowCount: Math.max(1, rowCount),
    columnCount,
    headerRow,
    firstDataRow,
    selected,
    index,
  }
}

/**
 * @param {object} spec { sheets: [...] }
 * @param {object} options
 * @returns {Buffer}
 */
function buildXlsx(spec, options = {}) {
  const rawSheets = Array.isArray(spec.sheets) && spec.sheets.length ? spec.sheets : [{ name: 'Sheet1', rows: [] }]
  const formats = []
  for (const sheet of rawSheets) {
    if (!Array.isArray(sheet.formats)) continue
    for (const format of sheet.formats) {
      if (typeof format === 'string' && format.trim() && !formats.includes(format.trim())) formats.push(format.trim())
    }
  }
  const used = new Set()
  const sheets = rawSheets.map((sheet, index) => {
    const normalized = { ...sheet, name: sheetName(sheet.name || 'Sheet' + (index + 1), used) }
    return { ...normalized, built: sheetXml(normalized, index, index === 0, formats) }
  })

  const sheetEntries = sheets.map((sheet, index) => (
    '<sheet name="' + escapeXml(sheet.name) + '" sheetId="' + (index + 1) + '" r:id="rId' + (index + 1) + '"/>'
  )).join('')
  const workbook = DECL + '<workbook xmlns="' + SHEET_NS + '" xmlns:r="' + R_NS + '">'
    + '<fileVersion appName="xl" lastEdited="7" lowestEdited="7" rupBuild="27126"/>'
    + '<workbookPr defaultThemeVersion="166925"/>'
    + '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews>'
    + '<sheets>' + sheetEntries + '</sheets>'
    + '<calcPr calcId="191029" fullCalcOnLoad="1"/>'
    + '</workbook>'

  const rels = sheets.map((sheet, index) => (
    { id: 'rId' + (index + 1), type: REL.worksheet, target: 'worksheets/sheet' + (index + 1) + '.xml' }
  ))
  rels.push({ id: 'rId' + (sheets.length + 1), type: REL.styles, target: 'styles.xml' })
  const workbookRels = relationshipsXml(rels)

  const parts = [
    { path: 'xl/workbook.xml', data: workbook },
    { path: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { path: 'xl/styles.xml', data: stylesXml(formats, options.font) },
    ...sheets.map((sheet, index) => ({ path: 'xl/worksheets/sheet' + (index + 1) + '.xml', data: sheet.built.xml })),
    ...docPropsParts('xlsx', {
      title: String(spec.title || ''),
      creator: String(spec.author || options.author || 'iuniva'),
      createdAt: options.createdAt,
    }, {}),
  ]
  const overrides = [
    { part: '/xl/workbook.xml', type: CT.workbook },
    { part: '/xl/styles.xml', type: CT.sheetStyles },
    ...sheets.map((sheet, index) => ({ part: '/xl/worksheets/sheet' + (index + 1) + '.xml', type: CT.worksheet })),
    { part: '/docProps/core.xml', type: CT.coreProps },
    { part: '/docProps/app.xml', type: CT.extendedProps },
  ]
  return buildPackage(rootRelsXml('xl/workbook.xml'), parts, overrides)
}

function resolveTarget(baseDir, target) {
  const clean = String(target || '').replace(/\\/g, '/')
  const segments = (baseDir + '/' + clean).split('/')
  const out = []
  for (const segment of segments) {
    if (!segment || segment === '.') continue
    if (segment === '..') out.pop()
    else out.push(segment)
  }
  return out.join('/')
}

function findMainPart(files, pattern) {
  const types = files.get('[Content_Types].xml')
  if (!types) return null
  try {
    const root = parseXml(types.toString('utf8'), '[Content_Types].xml')
    for (const node of childrenNamed(root, 'Override')) {
      const type = attrOf(node, 'ContentType') || ''
      if (pattern.test(type)) return String(attrOf(node, 'PartName') || '').replace(/^\//, '')
    }
  } catch {
    return null
  }
  return null
}

function sharedStrings(files) {
  const raw = files.get('xl/sharedStrings.xml')
  if (!raw) return []
  const root = parseXml(raw.toString('utf8'), 'xl/sharedStrings.xml')
  return childrenNamed(root, 'si').map((item) => childrenNamed(item, 't').map((node) => textOf(node)).join('') || textOf(item))
}

function readWorksheet(xmlText, name, shared, budget) {
  const root = parseXml(xmlText, name)
  const data = childNamed(root, 'sheetData')
  const rows = []
  if (!data) return { rows, truncated: false }
  for (const rowNode of childrenNamed(data, 'row')) {
    if (rows.length >= MAX_READ_ROWS || budget.cells <= 0) {
      budget.truncated = true
      break
    }
    const rowNumber = Number(attrOf(rowNode, 'r')) || rows.length + 1
    const row = []
    let column = 0
    for (const cell of childrenNamed(rowNode, 'c')) {
      if (budget.cells <= 0) {
        budget.truncated = true
        break
      }
      const reference = attrOf(cell, 'r') || ''
      const match = /^([A-Z]+)/.exec(reference)
      if (match) {
        let index = 0
        for (const char of match[1]) index = index * 26 + (char.charCodeAt(0) - 64)
        column = index - 1
      }
      const type = attrOf(cell, 't')
      const formula = childNamed(cell, 'f')
      const valueNode = childNamed(cell, 'v')
      const iso = childNamed(cell, 'is')
      let value
      if (type === 'inlineStr') {
        value = iso ? textOf(iso) : ''
      } else if (type === 's') {
        const index = Number(textOf(valueNode))
        value = Number.isInteger(index) ? shared[index] ?? '' : ''
      } else if (type === 'str') {
        value = textOf(valueNode)
      } else if (type === 'b') {
        value = textOf(valueNode) === '1'
      } else if (type === 'e') {
        value = textOf(valueNode)
      } else {
        const raw = textOf(valueNode)
        value = raw === '' ? '' : Number(raw)
        if (Number.isNaN(value)) value = raw
      }
      if (formula) value = '=' + textOf(formula)
      while (row.length < column) row.push('')
      row[column] = value
      column += 1
      budget.cells -= 1
    }
    while (row.length && (row[row.length - 1] === '' || row[row.length - 1] === undefined)) row.pop()
    while (rows.length < rowNumber - 1) rows.push([])
    rows.push(row)
  }
  return { rows, truncated: budget.truncated }
}

/**
 * 读取工作簿。返回每个 sheet 的二维数组、表头与 Markdown 预览。
 */
function readXlsx(files) {
  const workbookPath = findMainPart(files, /spreadsheetml\.sheet\.main\+xml/) || 'xl/workbook.xml'
  const workbookRaw = files.get(workbookPath)
  if (!workbookRaw) throw new Error('缺少工作簿部件：' + workbookPath)
  const baseDir = workbookPath.includes('/') ? workbookPath.slice(0, workbookPath.lastIndexOf('/')) : ''
  const root = parseXml(workbookRaw.toString('utf8'), workbookPath)
  const relsPath = (baseDir ? baseDir + '/' : '') + '_rels/' + (workbookPath.split('/').pop()) + '.rels'
  const relsRaw = files.get(relsPath)
  const relTargets = new Map()
  if (relsRaw) {
    const rels = parseXml(relsRaw.toString('utf8'), relsPath)
    for (const rel of childrenNamed(rels, 'Relationship')) {
      relTargets.set(attrOf(rel, 'Id'), attrOf(rel, 'Target'))
    }
  }
  const sharedRaw = files.get('xl/sharedStrings.xml')
  const shared = sharedRaw ? sharedStrings(files) : []
  const sheets = []
  const budget = { cells: MAX_READ_CELLS, truncated: false }
  for (const sheetNode of childrenNamed(childNamed(root, 'sheets'), 'sheet')) {
    const name = attrOf(sheetNode, 'name') || 'Sheet'
    const relId = attrOf(sheetNode, 'r:id')
    const target = relTargets.get(relId)
    if (!target) continue
    const partPath = resolveTarget(baseDir, target)
    const raw = files.get(partPath)
    if (!raw) {
      sheets.push({ name, rows: [], truncated: false, missing: true })
      continue
    }
    const parsed = readWorksheet(raw.toString('utf8'), partPath, shared, budget)
    sheets.push({ name, rows: parsed.rows, truncated: parsed.truncated })
  }
  const markdown = toMarkdown(sheets)
  return {
    format: 'xlsx',
    sheets,
    markdown,
    summary: {
      sheets: sheets.length,
      rows: sheets.reduce((sum, sheet) => sum + sheet.rows.length, 0),
      truncated: budget.truncated,
    },
  }
}

function toMarkdown(sheets) {
  const lines = []
  for (const sheet of sheets) {
    lines.push('## ' + sheet.name, '')
    if (sheet.missing) {
      lines.push('（部件缺失）', '')
      continue
    }
    if (!sheet.rows.length) {
      lines.push('（空表）', '')
      continue
    }
    const rows = sheet.rows
    const width = rows.reduce((max, row) => Math.max(max, row.length), 0)
    const cell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
    const header = rows[0]
    lines.push('| ' + Array.from({ length: width }, (_, index) => cell(header[index])).join(' | ') + ' |')
    lines.push('| ' + Array.from({ length: width }, () => '---').join(' | ') + ' |')
    for (const row of rows.slice(1)) {
      lines.push('| ' + Array.from({ length: width }, (_, index) => cell(row[index])).join(' | ') + ' |')
    }
    lines.push('')
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

function buildFromFiles(files) {
  const parsed = readZip(files)
  return readXlsx(parsed)
}

module.exports = { buildXlsx, readXlsx, buildFromFiles, stylesXml, SHEET_NS, R_NS }
