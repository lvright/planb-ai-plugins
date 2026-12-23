'use strict'

/**
 * Excel（.xlsx）生成与读取。
 *
 * 公式缓存只接受调用方提供的值，工作簿打开时仍会重算。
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
const ALIGNMENTS = ['', ' horizontal="center"', ' horizontal="left" indent="1"', ' horizontal="right" indent="1"']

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
  let name = String(raw || 'Sheet').replace(/[\[\]:*?/\\]/g, '_').trim().slice(0, 31).replace(/^'+|'+$/g, '')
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
    + '<font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="' + fontName + '"/><family val="2"/></font>'
    + '</fonts>'
  const fills = '<fills count="5">'
    + '<fill><patternFill patternType="none"/></fill>'
    + '<fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF1F5998"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF102B49"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFF0F5FB"/><bgColor indexed="64"/></patternFill></fill>'
    + '</fills>'
  const thin = '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD6E1EE"/></bottom><diagonal/></border>'
  const borders = '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + thin + '</borders>'
  const cellXfs = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>',
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>',
  ]
  // 每个数字格式共享相同的一组底色与对齐方式，避免隔行底色覆盖数字格式。
  const formatIds = [0, ...formats.map((_, index) => 164 + index)]
  for (const id of formatIds) {
    for (const fill of [0, 4]) {
      for (const align of ALIGNMENTS) {
        cellXfs.push('<xf numFmtId="' + id + '" fontId="0" fillId="' + fill + '" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"' + align + '/></xf>')
      }
    }
  }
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
  const start = '<c r="' + reference + '" s="' + style + '"'
  if (value == null || value === '') return start + '/>'
  if (typeof value === 'string' && value.startsWith('=') && value.length > 1) {
    return start + '><f>' + escapeXml(value.slice(1)) + '</f></c>'
  }
  let formula = ''
  if (typeof value === 'object') {
    const expression = typeof value.formula === 'string' ? value.formula.trim().replace(/^=/, '').trim() : ''
    if (!expression) throw new Error(reference + ' 的公式内容不能为空')
    formula = '<f>' + escapeXml(expression) + '</f>'
    value = value.cached
    if (value == null) return start + '>' + formula + '</c>'
    if (typeof value === 'string') return start + ' t="str">' + formula + '<v>' + escapeXml(value) + '</v></c>'
    if (!Number.isFinite(value) && typeof value !== 'boolean') throw new Error(reference + ' 的公式缓存值仅支持数字、文本或布尔值')
  }
  if (Number.isFinite(value)) return start + '>' + formula + '<v>' + value + '</v></c>'
  if (typeof value === 'boolean') return start + ' t="b">' + formula + '<v>' + (value ? 1 : 0) + '</v></c>'
  return start + ' t="inlineStr"><is><t xml:space="preserve">' + escapeXml(value) + '</t></is></c>'
}

// 列宽以数字字符计量。未知公式结果预留常用金额宽度，不让长公式本身撑宽整列。
function displayValue(value) {
  if (typeof value === 'string' && value.startsWith('=') && value.length > 1) return undefined
  if (value && typeof value === 'object') return value.cached
  return value
}

function lineWidths(value, format = '') {
  if (value == null) return [12]
  if (typeof value === 'number') {
    const pattern = format.split(';')[0]
    if (!pattern) return [String(value).length]
    const decimals = /\.(0+)/.exec(pattern)?.[1].length || 0
    const percent = pattern.includes('%')
    const digits = String(Math.floor(Math.abs(value) * (percent ? 100 : 1))).length
    const commas = pattern.includes(',') ? Math.floor((digits - 1) / 3) : 0
    const length = digits + commas + (value < 0 ? 1 : 0) + (decimals ? decimals + 1 : 0) + (percent ? 1 : 0)
    return [Math.max(pattern.length, length)]
  }
  return String(value ?? '').split(/\r\n?|\n/).map((line) => {
    let width = 0
    for (const char of line) width += char.codePointAt(0) > 255 ? 2 : 1
    return width
  })
}

function alignmentIndex(column, value) {
  if (column.center || typeof value === 'boolean') return 1
  if (column.width < 12 || value == null) return 0
  if (typeof value === 'string') return 2
  return column.fixed ? 0 : 3
}

function dataBarXml(columns, start, end) {
  if (end < start) return ''
  return Array.from(columns, (column, index) => {
    const name = columnName(column)
    return '<conditionalFormatting sqref="' + name + start + ':' + name + end + '">'
      + '<cfRule type="dataBar" priority="' + (index + 1) + '"><dataBar showValue="1">'
      + '<cfvo type="min"/><cfvo type="max"/><color rgb="FF74B4F5"/>'
      + '</dataBar></cfRule></conditionalFormatting>'
  }).join('')
}

function sheetXml(sheet, index, selected, formats) {
  const headers = Array.isArray(sheet.headers) ? sheet.headers : []
  const rows = Array.isArray(sheet.rows) ? sheet.rows : []
  const widths = Array.isArray(sheet.widths) ? sheet.widths : []
  const columnCount = rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), Math.max(headers.length, widths.length, 1))
  const dataBars = new Set(Array.isArray(sheet.dataBars) ? sheet.dataBars : [])
  for (const column of dataBars) {
    if (!Number.isInteger(column) || column < 0 || column >= columnCount) {
      throw new Error(sheet.name + ' 的数据条列索引需在 0 到 ' + (columnCount - 1) + ' 之间')
    }
  }
  const hasTitle = Boolean(sheet.title)
  const headerRow = hasTitle ? 2 : 1
  const firstDataRow = headers.length ? headerRow + 1 : headerRow
  const titleMerged = hasTitle && columnCount > 1
  const allRows = []
  if (hasTitle) allRows.push([sheet.title])
  if (headers.length) allRows.push(headers.slice(0, columnCount))
  for (const row of rows) allRows.push(Array.isArray(row) ? row : [])
  const rowCount = allRows.length
  if (columnCount > 16384 || rowCount > 1048576) throw new Error(sheet.name + ' 超出工作表行列上限')
  const lastColumn = columnName(columnCount - 1)
  const dimension = 'A1:' + lastColumn + Math.max(1, rowCount)

  const filtered = headers.length > 0 && sheet.autoFilter !== false && rows.length > 0
  const headerPadding = filtered ? 5 : 2
  const columns = Array.from({ length: columnCount }, (_, i) => {
    const format = Array.isArray(sheet.formats) && typeof sheet.formats[i] === 'string' ? sheet.formats[i].trim() : ''
    const width = Number(widths[i])
    const fixed = Number.isFinite(width) && width > 0
    return {
      name: columnName(i),
      format,
      style: 3 + (formats.indexOf(format) + 1) * 2 * ALIGNMENTS.length,
      center: /^(序号|序|项次|No\.?)$/i.test(String(headers[i] || '').trim()),
      fixed,
      width: fixed ? Math.min(width, 255) : dataBars.has(i) ? 18 : 10,
    }
  })
  for (let i = hasTitle ? 1 : 0; i < rowCount; i++) {
    const header = i + 1 < firstDataRow
    allRows[i].forEach((value, col) => {
      const column = columns[col]
      if (column.fixed || column.width >= 48 || value == null) return
      for (const width of lineWidths(displayValue(value), header ? '' : column.format)) {
        const required = header ? Math.ceil(width * 1.1) + headerPadding : width + 5
        column.width = Math.max(column.width, Math.min(48, required))
      }
    })
  }
  const totalWidth = columns.reduce((sum, column) => sum + column.width, 0)
  const sheetRows = allRows.map((row, rowIndex) => {
    const rowNumber = rowIndex + 1
    const title = hasTitle && rowNumber === 1
    const header = headers.length > 0 && rowNumber === headerRow
    const stripe = (rowNumber - firstDataRow) % 2 ? ALIGNMENTS.length : 0
    const cells = []
    let lines = 1
    for (let i = 0; i < (header ? columnCount : row.length); i++) {
      const column = columns[i]
      const value = displayValue(row[i])
      const align = alignmentIndex(column, value)
      const style = title ? 1 : header ? 2 : column.style + stripe + align
      cells.push(cellXml(column.name + rowNumber, row[i], style))
      if (typeof value !== 'string') continue
      const contentWidth = title ? (totalWidth - 2) / 1.5 : header ? (column.width - headerPadding) / 1.1 : column.width - (align === 2 ? 5 : 2)
      const available = Math.max(2, contentWidth)
      const wrapped = lineWidths(value).reduce((count, width) => count + Math.max(1, Math.ceil(width / available)), 0)
      lines = Math.max(lines, wrapped)
    }
    const height = Math.min(409, title ? lines * 25 + 13 : lines * 18 + (header ? 10 : 6))
    return '<row r="' + rowNumber + '" ht="' + height + '" customHeight="1">' + cells.join('') + '</row>'
  }).join('')

  const cols = '<cols>' + columns.map((column, i) => (
    '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + column.width + '" customWidth="1"/>'
  )).join('') + '</cols>'

  const freeze = sheet.freezeHeader !== false && headers.length > 0
  const pane = freeze
    ? '<pane ySplit="' + headerRow + '" topLeftCell="A' + (headerRow + 1) + '" activePane="bottomLeft" state="frozen"/>'
      + '<selection pane="bottomLeft" activeCell="A' + (headerRow + 1) + '" sqref="A' + (headerRow + 1) + '"/>'
    : '<selection activeCell="A1" sqref="A1"/>'
  const sheetView = '<sheetViews><sheetView showGridLines="0"' + (selected ? ' tabSelected="1"' : '') + ' workbookViewId="0">' + pane + '</sheetView></sheetViews>'

  const lastRowNumber = Math.max(headerRow, rowCount)
  const filter = filtered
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
      + '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
      + '<dimension ref="' + dimension + '"/>'
      + sheetView
      + '<sheetFormatPr defaultRowHeight="18"/>'
      + cols
      + '<sheetData>' + sheetRows + '</sheetData>'
      + filter
      + mergeXml
      + dataBarXml(dataBars, firstDataRow, rowCount)
      + '<printOptions horizontalCentered="1"/>'
      + '<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.6" header="0.25" footer="0.25"/>'
      + '<pageSetup paperSize="9" orientation="' + (totalWidth > 90 ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>'
      + '<headerFooter><oddFooter>&amp;L&amp;A&amp;R第 &amp;P 页，共 &amp;N 页</oddFooter></headerFooter>'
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
  const printTitles = sheets.map((sheet, index) => {
    const count = sheet.built.firstDataRow - 1
    if (!count) return ''
    const reference = "'" + sheet.name.replace(/'/g, "''") + "'!$1:$" + count
    return '<definedName name="_xlnm.Print_Titles" localSheetId="' + index + '">' + escapeXml(reference) + '</definedName>'
  }).join('')
  const workbook = DECL + '<workbook xmlns="' + SHEET_NS + '" xmlns:r="' + R_NS + '">'
    + '<fileVersion appName="xl" lastEdited="7" lowestEdited="7" rupBuild="27126"/>'
    + '<workbookPr defaultThemeVersion="166925"/>'
    + '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews>'
    + '<sheets>' + sheetEntries + '</sheets>'
    + (printTitles ? '<definedNames>' + printTitles + '</definedNames>' : '')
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
  if (!workbookRaw) throw new Error('Excel 工作簿内容缺失，请确认文件完整')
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
