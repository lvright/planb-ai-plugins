/**
 * 财务报表 Excel 导出：不依赖第三方表格库，直接生成标准 OOXML .xlsx。
 *
 * 输出包含标题、编制单位 / 期间 / 单位、表头、合并单元格、边框、数字格式、
 * 合计行加粗、冻结表头、A4 横向 / 纵向与页码页脚，Excel / WPS 打开即为完整报表版式。
 */
import { zipSync, strToU8 } from 'fflate'

const AMOUNT_FORMAT = '#,##0.00;[Red]-#,##0.00'
const QTY_FORMAT = '#,##0.##;[Red]-#,##0.##'
const PERCENT_FORMAT = '0.00%'
const NUM_AMOUNT = 164
const NUM_QTY = 165
const NUM_PERCENT = 166

const STYLE = {
  title: 1,
  meta: 2,
  tableTitle: 3,
  header: 4,
  text: 6,
  num: 8,
  center: 9,
  section: 10,
  totalText: 11,
  totalNum: 12,
  totalCenter: 13,
  indent: 14,
  signature: 15,
  footer: 16,
}

function xml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\u0000-\u0008|\u000B|\u000C|\u000E-\u001F/g, '')
}

function colName(index) {
  let value = Number(index) + 1
  let name = ''
  while (value > 0) {
    const rest = (value - 1) % 26
    name = String.fromCharCode(65 + rest) + name
    value = Math.floor((value - 1) / 26)
  }
  return name
}

function cellRef(row, col) {
  return colName(col) + (row + 1)
}

function sanitizeSheetName(value) {
  const name = String(value || '报表').replace(/[\\/?*\[\]:]/g, '·').trim().slice(0, 31)
  return name || '报表'
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function todayText() {
  const now = new Date()
  return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate())
}

function displayWidth(text) {
  let width = 0
  for (const char of String(text === undefined || text === null ? '' : text)) {
    width += /[\u2E80-\u9FFF\uFF00-\uFFEF]/.test(char) ? 2 : 1
  }
  return width
}

/** 把抽取模型整理成统一表格结构，兼容字符串 / 数字 / 对象单元格。 */
export function normalizeReportModel(model) {
  const source = model && typeof model === 'object' ? model : {}
  const title = String(source.title || '财务报表')
  const tables = (Array.isArray(source.tables) ? source.tables : []).map((table) => {
    const headers = (Array.isArray(table.headers) ? table.headers : []).map((cell) => {
      const item = cell && typeof cell === 'object' ? cell : { text: cell }
      return { text: String(item.text === undefined || item.text === null ? '' : item.text), numeric: Boolean(item.numeric), align: item.align || '' }
    })
    const rows = (Array.isArray(table.rows) ? table.rows : []).map((row) => {
      const sourceRow = row && typeof row === 'object' && !Array.isArray(row) ? row : { cells: row }
      const style = String(sourceRow.style || '')
      const cells = (Array.isArray(sourceRow.cells) ? sourceRow.cells : []).map((cell) => {
        if (cell && typeof cell === 'object') {
          return {
            text: cell.text === undefined || cell.text === null ? '' : String(cell.text),
            value: cell.value,
            numeric: Boolean(cell.numeric),
            format: cell.format || '',
            style: cell.style || '',
            colSpan: Math.max(1, Number(cell.colSpan) || 1),
            rowSpan: Math.max(1, Number(cell.rowSpan) || 1),
            align: cell.align || '',
          }
        }
        return { text: cell === undefined || cell === null ? '' : String(cell), value: cell, numeric: typeof cell === 'number', format: '', style: '', colSpan: 1, rowSpan: 1, align: '' }
      })
      return { cells, style }
    })
    return { title: String(table.title || ''), headers, rows }
  })
  return {
    title,
    company: String(source.company || ''),
    period: String(source.period || ''),
    unit: String(source.unit || '元'),
    metaLines: (Array.isArray(source.metaLines) ? source.metaLines : []).filter(Boolean).map((item) => String(item)),
    summary: (Array.isArray(source.summary) ? source.summary : []).filter((item) => item && item.label),
    tables,
    signatures: (Array.isArray(source.signatures) ? source.signatures : []).filter(Boolean).map((item) => String(item)),
    orientation: source.orientation === 'portrait' ? 'portrait' : 'landscape',
    filename: String(source.filename || ''),
  }
}

function tableColumnCount(table) {
  const max = (cells) => cells.reduce((sum, cell) => sum + Math.max(1, Number(cell.colSpan) || 1), 0)
  return Math.max(1, table.headers.length, ...table.rows.map((row) => max(row.cells)))
}

function buildSheetRows(report) {
  const maxCols = Math.max(1, ...report.tables.map(tableColumnCount))
  const rows = []
  const merges = []
  let firstHeaderRow = -1
  const pushRow = (cells, height) => {
    const rowIndex = rows.length
    rows.push({ cells, height: height || 0 })
    return rowIndex
  }
  const mergeRow = (rowIndex, colSpan, value, style, height) => {
    const cells = []
    for (let i = 0; i < colSpan; i += 1) cells.push({ value: i === 0 ? value : '', style, text: true, skipWidth: true })
    const index = pushRow(cells, height)
    if (colSpan > 1) merges.push({ s: { r: index, c: 0 }, e: { r: index, c: colSpan - 1 } })
    return index
  }
  mergeRow(0, maxCols, report.title, STYLE.title, 34)
  const metaLines = report.metaLines.length ? report.metaLines : [
    report.company ? '编制单位：' + report.company : '编制单位：—',
    report.period ? '期间：' + report.period : '',
    '金额单位：' + (report.unit || '元'),
    '打印日期：' + todayText(),
  ].filter(Boolean)
  for (const line of metaLines) mergeRow(0, maxCols, line, STYLE.meta, 18)
  const summaryTable = report.summary.length ? { title: '关键指标', headers: [{ text: '指标', numeric: false }, { text: '数值', numeric: true }, { text: '补充说明', numeric: false }], rows: report.summary.map((item) => ({ style: '', cells: [{ text: item.label, numeric: false, colSpan: 1 }, { text: item.value, numeric: false, colSpan: 1 }, { text: item.foot || '', numeric: false, colSpan: 1 }] })) } : null
  const tables = summaryTable ? [summaryTable, ...report.tables] : report.tables
  for (const table of tables) {
    if (table.title) mergeRow(0, maxCols, table.title, STYLE.tableTitle, 22)
    if (table.headers.length) {
      const headerCells = table.headers.map((header) => ({
        value: header.text, style: STYLE.header, text: true, center: true,
      }))
      while (headerCells.length < maxCols) headerCells.push({ value: '', style: STYLE.header, text: true })
      const rowIndex = pushRow(headerCells.slice(0, maxCols), 26)
      if (firstHeaderRow < 0) firstHeaderRow = rowIndex
    }
    for (const row of table.rows) {
      const style = row.style || ''
      const rowStyle = style === 'total' ? 'total' : style === 'section' ? 'section' : ''
      const cells = []
      let col = 0
      for (const cell of row.cells) {
        const span = Math.max(1, Number(cell.colSpan) || 1)
        let cellStyle
        if (rowStyle === 'section') cellStyle = STYLE.section
        else if (rowStyle === 'total') cellStyle = cell.numeric ? STYLE.totalNum : (cell.align === 'center' ? STYLE.totalCenter : STYLE.totalText)
        else if (cell.numeric) cellStyle = STYLE.num
        else if (cell.align === 'center') cellStyle = STYLE.center
        else if (cell.style === 'indent' || cell.align === 'indent') cellStyle = STYLE.indent
        else cellStyle = STYLE.text
        cells.push({ value: cell.value !== undefined && cell.value !== null ? cell.value : cell.text, style: cellStyle, text: !cell.numeric, numericFormat: cell.format })
        for (let extra = 1; extra < span; extra += 1) cells.push({ value: '', style: cellStyle, text: true })
        col += span
      }
      while (cells.length < maxCols) cells.push({ value: '', style: rowStyle === 'total' ? STYLE.totalText : STYLE.text, text: true })
      const rowIndex = pushRow(cells.slice(0, maxCols), rowStyle === 'section' ? 22 : 20)
      let mergeCol = 0
      for (const cell of row.cells) {
        const span = Math.max(1, Number(cell.colSpan) || 1)
        if (span > 1) merges.push({ s: { r: rowIndex, c: mergeCol }, e: { r: rowIndex, c: mergeCol + span - 1 } })
        mergeCol += span
      }
    }
  }
  const signatureText = (report.signatures.length ? report.signatures : ['单位负责人：', '主管会计：', '制表：财务部', '打印日期：' + todayText()]).join('    ')
  mergeRow(0, maxCols, '', STYLE.meta, 10)
  mergeRow(0, maxCols, signatureText, STYLE.signature, 24)
  mergeRow(0, maxCols, '本报表由系统根据已过账业务数据生成 · 金额单位：' + (report.unit || '元'), STYLE.footer, 18)
  return { rows, merges, maxCols, firstHeaderRow }
}

function styleXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="3">'
    + '<numFmt numFmtId="164" formatCode="' + xml(AMOUNT_FORMAT) + '"/>'
    + '<numFmt numFmtId="165" formatCode="' + xml(QTY_FORMAT) + '"/>'
    + '<numFmt numFmtId="166" formatCode="' + xml(PERCENT_FORMAT) + '"/>'
    + '</numFmts>'
    + '<fonts count="9">'
    + '<font><sz val="11"/><name val="宋体"/><family val="2"/></font>'
    + '<font><b/><sz val="18"/><name val="黑体"/><family val="2"/></font>'
    + '<font><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><b/><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><b/><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><b/><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><b/><sz val="10"/><name val="宋体"/><family val="2"/></font>'
    + '<font><sz val="9"/><color rgb="FF667085"/><name val="宋体"/><family val="2"/></font>'
    + '</fonts>'
    + '<fills count="5">'
    + '<fill><patternFill patternType="none"/></fill>'
    + '<fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFEFF4FB"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F4F7"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFE8F1FE"/><bgColor indexed="64"/></patternFill></fill>'
    + '</fills>'
    + '<borders count="2">'
    + '<border><left/><right/><top/><bottom/><diagonal/></border>'
    + '<border><left style="thin"><color rgb="FF9AA4B2"/></left><right style="thin"><color rgb="FF9AA4B2"/></right><top style="thin"><color rgb="FF9AA4B2"/></top><bottom style="thin"><color rgb="FF9AA4B2"/></bottom><diagonal/></border>'
    + '</borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="21">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="6" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="7" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="7" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="7" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="8" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="165" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '<xf numFmtId="166" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '<xf numFmtId="165" fontId="7" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '<xf numFmtId="166" fontId="7" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'
    + '</cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '<dxfs count="0"/>'
    + '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>'
    + '</styleSheet>'
}

function formatIdOf(cell, headerText) {
  if (cell.numericFormat === 'percent' || cell.numericFormat === 'qty') return cell.numericFormat === 'percent' ? NUM_PERCENT : NUM_QTY
  const header = String(headerText || '')
  if (/(率|占比|比例|毛利率|净利率)$/.test(header) || /(率|占比|比例)/.test(header)) return NUM_PERCENT
  if (/(数量|件数|天数|次数|库位|人数)/.test(header)) return NUM_QTY
  return NUM_AMOUNT
}

function sheetXml(report, sheetRows) {
  const { rows, merges, maxCols, firstHeaderRow } = sheetRows
  const widths = []
  for (let col = 0; col < maxCols; col += 1) {
    let width = 10
    for (const row of rows) {
      const cell = row.cells[col]
      if (!cell || cell.skipWidth) continue
      const text = cell.value === undefined || cell.value === null ? '' : String(cell.value)
      width = Math.max(width, Math.min(42, displayWidth(text) + 2))
    }
    widths.push(width)
  }
  const headerTexts = []
  if (firstHeaderRow >= 0) {
    for (let col = 0; col < maxCols; col += 1) {
      const cell = rows[firstHeaderRow].cells[col]
      headerTexts.push(cell ? String(cell.value || '') : '')
    }
  }
  const rowXml = rows.map((row, rowIndex) => {
    const height = row.height ? ' ht="' + row.height + '" customHeight="1"' : ''
    const cells = row.cells.map((cell, colIndex) => {
      const ref = cellRef(rowIndex, colIndex)
      let style = cell.style || 0
      const isNumeric = cell.text === false && typeof cell.value === 'number' && Number.isFinite(cell.value)
      if (cell.value === '' || cell.value === undefined || cell.value === null) {
        return '<c r="' + ref + '" s="' + style + '"/>'
      }
      if (isNumeric) {
        const formatId = formatIdOf(cell, headerTexts[colIndex])
        let numericStyle = style
        if (style === STYLE.num) numericStyle = formatId === NUM_AMOUNT ? STYLE.num : (formatId === NUM_QTY ? 17 : 18)
        if (style === STYLE.totalNum) numericStyle = formatId === NUM_AMOUNT ? STYLE.totalNum : (formatId === NUM_QTY ? 19 : 20)
        return '<c r="' + ref + '" s="' + numericStyle + '"><v>' + Number(cell.value) + '</v></c>'
      }
      return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xml(cell.value) + '</t></is></c>'
    }).join('')
    return '<row r="' + (rowIndex + 1) + '"' + height + '>' + cells + '</row>'
  }).join('')
  const mergeXml = merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map((merge) => '<mergeCell ref="' + cellRef(merge.s.r, merge.s.c) + ':' + cellRef(merge.e.r, merge.e.c) + '"/>').join('') + '</mergeCells>' : ''
  const freezeRow = firstHeaderRow >= 0 ? firstHeaderRow + 1 : 0
  const pane = freezeRow > 0 ? '<pane ySplit="' + freezeRow + '" topLeftCell="A' + (freezeRow + 1) + '" activePane="bottomLeft" state="frozen"/>' : ''
  const orientation = report.orientation === 'portrait' ? 'portrait' : 'landscape'
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheetPr><pageSetUpPr fitToPage="1" autoPageBreaks="1"/></sheetPr>'
    + '<dimension ref="A1:' + cellRef(Math.max(0, rows.length - 1), Math.max(0, maxCols - 1)) + '"/>'
    + '<sheetViews><sheetView workbookViewId="0" showGridLines="0">' + pane + '</sheetView></sheetViews>'
    + '<sheetFormatPr defaultRowHeight="20"/>'
    + '<cols>' + widths.map((width, index) => '<col min="' + (index + 1) + '" max="' + (index + 1) + '" width="' + width + '" customWidth="1"/>').join('') + '</cols>'
    + '<sheetData>' + rowXml + '</sheetData>'
    + mergeXml
    + '<printOptions horizontalCentered="1"/>'
    + '<pageMargins left="0.31" right="0.31" top="0.55" bottom="0.55" header="0.2" footer="0.2"/>'
    + '<pageSetup paperSize="9" orientation="' + orientation + '" fitToWidth="1" fitToHeight="0" horizontalDpi="300" verticalDpi="300"/>'
    + '<headerFooter><oddHeader>&amp;L' + xml(report.title) + '&amp;R' + xml(report.period || '') + '</oddHeader><oddFooter>&amp;L' + xml(report.company || '') + ' · ' + xml(report.title) + '&amp;R第 &amp;P 页 / 共 &amp;N 页</oddFooter></headerFooter>'
    + '</worksheet>'
}

export function buildFinanceXlsx(model) {
  const report = normalizeReportModel(model)
  const rows = buildSheetRows(report)
  const files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
      + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
      + '</Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
      + '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'
      + '</Relationships>',
    'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
      + '<dc:title>' + xml(report.title) + '</dc:title><dc:creator>AI MOM 财务</dc:creator><cp:lastModifiedBy>AI MOM 财务</cp:lastModifiedBy>'
      + '<dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created>'
      + '<dcterms:modified xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:modified></cp:coreProperties>',
    'docProps/app.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>AI MOM ERP</Application><Company>' + xml(report.company) + '</Company></Properties>',
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews>'
      + '<sheets><sheet name="' + xml(sanitizeSheetName(report.title)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
      + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
      + '</Relationships>',
    'xl/styles.xml': styleXml(),
    'xl/worksheets/sheet1.xml': sheetXml(report, rows),
  }
  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)])), { level: 6 })
  return zipped
}

export function financeXlsxFilename(model) {
  const report = normalizeReportModel(model)
  const base = report.filename || [report.title, report.period].filter(Boolean).join('-') || '财务报表'
  return String(base).replace(/[\\/:*?"<>|]/g, '-') + (String(base).endsWith('.xlsx') ? '' : '.xlsx')
}

export function downloadFinanceXlsx(model) {
  const bytes = buildFinanceXlsx(model)
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = financeXlsxFilename(model)
  link.rel = 'noopener'
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1200)
  return link.download
}
