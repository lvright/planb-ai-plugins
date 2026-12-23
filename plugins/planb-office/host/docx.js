'use strict'

// 显式定义段落与表格样式，避免受本机默认模板影响。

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

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAGES = {
  A4: { width: 11906, height: 16838 },
  A3: { width: 16838, height: 23811 },
  Letter: { width: 12240, height: 15840 },
}
const MARGINS = { normal: 1440, narrow: 720, moderate: 1080 }
const CM_TO_TWIPS = 566.9291

function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function pageGeometry(page = {}) {
  const sizeName = String(page.size || 'A4')
  const size = Object.hasOwn(PAGES, sizeName) ? PAGES[sizeName] : PAGES.A4
  const landscape = String(page.orientation || '').toLowerCase() === 'landscape'
  const width = landscape ? size.height : size.width
  const height = landscape ? size.width : size.height
  let margins = { top: 1440, right: 1440, bottom: 1440, left: 1440 }
  if (page.margins && typeof page.margins === 'object') {
    const source = page.margins
    const toTwips = (value, fallback) => {
      const number = Number(value)
      return Number.isFinite(number) ? Math.round(number * CM_TO_TWIPS) : fallback
    }
    margins = {
      top: toTwips(source.top, margins.top),
      right: toTwips(source.right, margins.right),
      bottom: toTwips(source.bottom, margins.bottom),
      left: toTwips(source.left, margins.left),
    }
  } else if (page.margins && Object.hasOwn(MARGINS, String(page.margins))) {
    const value = MARGINS[String(page.margins)]
    margins = { top: value, right: value, bottom: value, left: value }
  }
  if (Object.values(margins).some((margin) => margin < 0)
    || margins.left + margins.right >= width || margins.top + margins.bottom >= height) {
    throw new Error('页边距不能为负，左右或上下边距之和应小于纸张宽度或高度。')
  }
  return { width, height, margins, landscape, contentWidth: width - margins.left - margins.right }
}

function runXml(text, format = {}) {
  const props = []
  if (format.bold) props.push('<w:b/>')
  if (format.italic) props.push('<w:i/>')
  if (format.color && /^#?[0-9a-f]{6}$/i.test(format.color)) {
    props.push('<w:color w:val="' + String(format.color).replace(/^#/, '') + '"/>')
  }
  if (format.size) {
    const half = clampInt(Number(format.size) * 2, 8, 200, 21)
    props.push('<w:sz w:val="' + half + '"/><w:szCs w:val="' + half + '"/>')
  }
  const rPr = props.length ? '<w:rPr>' + props.join('') + '</w:rPr>' : ''
  const lines = String(text ?? '').split(/\r\n?|\n/)
  return lines.map((line, index) => {
    const breakXml = index > 0 ? '<w:r><w:br/></w:r>' : ''
    return breakXml + '<w:r>' + rPr + '<w:t xml:space="preserve">' + escapeXml(line) + '</w:t></w:r>'
  }).join('')
}

function paragraphXml(text, options = {}) {
  const props = []
  if (options.style) props.push('<w:pStyle w:val="' + options.style + '"/>')
  if (options.keepNext) props.push('<w:keepNext/>')
  if (options.numId) {
    props.push('<w:numPr><w:ilvl w:val="' + clampInt(options.level, 0, 2, 0) + '"/><w:numId w:val="' + options.numId + '"/></w:numPr>')
  }
  if (options.cell) props.push('<w:wordWrap w:val="0"/>')
  if (options.spacing) props.push(options.spacing)
  const align = options.align === 'justify' ? 'both' : options.align
  if (['center', 'right', 'both'].includes(align)) props.push('<w:jc w:val="' + align + '"/>')
  const pPr = props.length ? '<w:pPr>' + props.join('') + '</w:pPr>' : ''
  const lead = options.lead ? runXml(options.lead, { bold: true, color: '174E80' }) : ''
  return '<w:p>' + pPr + lead + runXml(text, options) + '</w:p>'
}

function listItems(block) {
  const raw = Array.isArray(block.items) ? block.items : []
  return raw.map((item) => {
    if (item && typeof item === 'object') return { text: String(item.text ?? ''), level: clampInt(item.level, 0, 2, 0) }
    return { text: String(item ?? ''), level: 0 }
  }).filter((item) => item.text.trim())
}

// 按半角字符估算最长一行，限制超长备注对短列的挤占。
function cellUnits(value) {
  let units = 0
  let longest = 0
  for (const char of String(value ?? '')) {
    if (char === '\n' || char === '\r') units = 0
    else units += char.codePointAt(0) > 255 ? 2 : 1
    if (units >= 44) return 44
    longest = Math.max(units, longest)
  }
  return longest
}

function tableColumns(block, rows, headers, columnCount, contentWidth) {
  const explicitWidths = Array.isArray(block.widths) && block.widths.length === columnCount
    && block.widths.every((value) => Number.isFinite(Number(value)) && Number(value) > 0)
  const explicitNumbers = Array.isArray(block.numericColumns)
  const numeric = new Set(explicitNumbers ? block.numericColumns.map(Number) : [])
  const ratios = Array.from({ length: columnCount }, (_, index) => {
    let longest = Math.max(5, cellUnits(headers?.[index]))
    let numbers = 0
    let others = 0
    for (const row of rows) {
      const value = Array.isArray(row) ? row[index] : undefined
      if (value == null || value === '') continue
      if (!explicitWidths) longest = Math.max(longest, cellUnits(value))
      if (typeof value === 'number' || /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?%?$/.test(value)) numbers++
      else others++
    }
    if (!explicitNumbers && numbers && !others) numeric.add(index)
    return explicitWidths ? Number(block.widths[index]) : longest + 2
  })
  const sum = ratios.reduce((total, ratio) => total + ratio, 0)
  const widths = ratios.map((ratio) => Math.floor(contentWidth * (ratio / sum)))
  widths[widths.length - 1] += contentWidth - widths.reduce((total, width) => total + width, 0)
  return { widths, numeric }
}

function tableXml(block, geometry) {
  const rows = Array.isArray(block.rows) ? block.rows : []
  const headers = Array.isArray(block.headers) && block.headers.length ? block.headers : null
  const allRows = headers ? [headers, ...rows] : rows
  const columnCount = allRows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0)
  if (!columnCount) return ''
  const { widths, numeric } = tableColumns(block, rows, headers, columnCount, geometry.contentWidth)

  const borders = '<w:tblBorders>'
    + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => (
      '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="D8E2ED"/>'
    )).join('')
    + '</w:tblBorders>'
  const tblPr = '<w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="' + geometry.contentWidth + '" w:type="dxa"/>'
    + '<w:jc w:val="center"/>' + borders + '<w:tblLayout w:type="fixed"/>'
    + '<w:tblCellMar><w:top w:w="90" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar>'
    + '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>'
  const grid = '<w:tblGrid>' + widths.map((width) => '<w:gridCol w:w="' + width + '"/>').join('') + '</w:tblGrid>'

  const rowXml = allRows.map((row, rowIndex) => {
    const cells = Array.isArray(row) ? row : []
    const isHeader = Boolean(headers) && rowIndex === 0
    const trPr = isHeader ? '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'
    const cellXml = widths.map((width, columnIndex) => {
      const value = cells[columnIndex] === undefined || cells[columnIndex] === null ? '' : String(cells[columnIndex])
      const shaded = (rowIndex - (headers ? 1 : 0)) % 2 === 1
      const fill = isHeader ? '20476A' : shaded ? 'F1F6FA' : 'FFFFFF'
      const shading = '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>'
      const paragraph = paragraphXml(value, {
        cell: true,
        keepNext: isHeader && rows.length > 0,
        bold: isHeader,
        color: isHeader ? 'FFFFFF' : '243B51',
        size: 10,
        align: numeric.has(columnIndex) ? 'right' : 'left',
        spacing: '<w:spacing w:before="0" w:after="0" w:line="260" w:lineRule="auto"/>',
      })
      return '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + shading
        + '<w:vAlign w:val="center"/></w:tcPr>' + paragraph + '</w:tc>'
    }).join('')
    return '<w:tr>' + trPr + cellXml + '</w:tr>'
  }).join('')
  return '<w:tbl>' + tblPr + grid + rowXml + '</w:tbl>'
}

function blockXml(block, geometry) {
  const type = String(block && block.type ? block.type : 'paragraph')
  if (type === 'heading') {
    const level = clampInt(block.level, 1, 3, 1)
    return paragraphXml(block.text, { style: 'Heading' + level })
  }
  if (type === 'paragraph' || type === 'text') {
    return paragraphXml(block.text, {
      align: block.align,
      bold: block.bold,
      italic: block.italic,
      color: block.color,
      size: block.size,
    })
  }
  if (type === 'bullets' || type === 'numbers') {
    const numberId = type === 'numbers' ? 2 : 1
    return listItems(block).map((item) => paragraphXml(item.text, { style: 'ListParagraph', numId: numberId, level: item.level })).join('')
  }
  if (type === 'callout') {
    const lead = block.title ? block.title + (block.text ? '　' : '') : ''
    return lead || block.text ? paragraphXml(block.text, { style: 'Callout', lead }) : ''
  }
  if (type === 'table') {
    const caption = block.caption
      ? paragraphXml(block.caption, {
        keepNext: true,
        bold: true,
        size: 10,
        color: '415B76',
        spacing: '<w:spacing w:before="160" w:after="100"/>',
      })
      : ''
    return caption + tableXml(block, geometry)
  }
  if (type === 'pageBreak') {
    return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
  }
  if (type === 'spacer') {
    return '<w:p><w:pPr><w:spacing w:after="' + clampInt(block.size, 0, 720, 120) + '"/></w:pPr></w:p>'
  }
  return ''
}

function stylesXml(font) {
  const fonts = '<w:rFonts w:ascii="' + escapeXml(font) + '" w:hAnsi="' + escapeXml(font)
    + '" w:eastAsia="' + escapeXml(font) + '" w:cs="' + escapeXml(font) + '"/>'
  return DECL + '<w:styles xmlns:w="' + WORD_NS + '" xmlns:r="' + R_NS + '">'
    + '<w:docDefaults><w:rPrDefault><w:rPr>' + fonts + '<w:color w:val="23364B"/><w:sz w:val="22"/><w:szCs w:val="22"/>'
    + '<w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:widowControl/><w:kinsoku/><w:autoSpaceDE/><w:autoSpaceDN/>'
    + '<w:spacing w:after="120" w:line="324" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/>'
    + '<w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/>'
    + '<w:spacing w:before="180" w:after="100" w:line="288" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>'
    + '<w:rPr><w:b/><w:color w:val="102B46"/><w:sz w:val="48"/><w:szCs w:val="48"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/>'
    + '<w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr>'
    + '<w:rPr><w:color w:val="5B6B7F"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>'
    + ['Heading1', 'Heading2', 'Heading3'].map((id, index) => {
      const size = [36, 28, 24][index]
      const before = [320, 260, 200][index]
      const after = [140, 120, 100][index]
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="heading ' + (index + 1) + '"/>'
        + '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>'
        + '<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="' + before + '" w:after="' + after + '"/><w:outlineLvl w:val="' + index + '"/></w:pPr>'
        + '<w:rPr><w:b/><w:color w:val="174E80"/><w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr></w:style>'
    }).join('')
    + '<w:style w:type="paragraph" w:styleId="Callout"><w:name w:val="提示"/><w:basedOn w:val="Normal"/>'
    + '<w:next w:val="Normal"/><w:qFormat/><w:pPr><w:pBdr><w:left w:val="single" w:sz="20" w:space="8" w:color="246DAE"/></w:pBdr>'
    + '<w:shd w:val="clear" w:fill="EFF6FC"/><w:spacing w:before="140" w:after="180" w:line="360" w:lineRule="auto"/>'
    + '<w:ind w:left="220" w:right="120"/></w:pPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="PageInfo"><w:name w:val="页眉页脚"/><w:basedOn w:val="Normal"/>'
    + '<w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>'
    + '<w:rPr><w:color w:val="50667D"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/>'
    + '<w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/></w:pPr></w:style>'
    + '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/></w:style>'
    + '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/>'
    + '<w:qFormat/><w:tblPr><w:tblBorders>'
    + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => (
      '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="C9D3E0"/>'
    )).join('')
    + '</w:tblBorders></w:tblPr></w:style>'
    + '</w:styles>'
}

function numberingXml() {
  const bulletLevels = ['•', '–', '·'].map((char, level) => (
    '<w:lvl w:ilvl="' + level + '"><w:start w:val="1"/><w:numFmt w:val="bullet"/>'
    + '<w:lvlText w:val="' + char + '"/><w:lvlJc w:val="left"/>'
    + '<w:pPr><w:ind w:left="' + (720 + level * 360) + '" w:hanging="360"/></w:pPr>'
    + '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:hint="default"/></w:rPr></w:lvl>'
  )).join('')
  const numberLevels = [0, 1, 2].map((level) => (
    '<w:lvl w:ilvl="' + level + '"><w:start w:val="1"/><w:numFmt w:val="decimal"/>'
    + '<w:lvlText w:val="%' + (level + 1) + '."/><w:lvlJc w:val="left"/>'
    + '<w:pPr><w:ind w:left="' + (720 + level * 360) + '" w:hanging="360"/></w:pPr></w:lvl>'
  )).join('')
  return DECL + '<w:numbering xmlns:w="' + WORD_NS + '">'
    + '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>' + bulletLevels + '</w:abstractNum>'
    + '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="multilevel"/>' + numberLevels + '</w:abstractNum>'
    + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    + '<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>'
    + '</w:numbering>'
}

function settingsXml() {
  return DECL + '<w:settings xmlns:w="' + WORD_NS + '">'
    + '<w:zoom w:percent="100"/><w:defaultTabStop w:val="420"/>'
    + '<w:characterSpacingControl w:val="doNotCompress"/>'
    + '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>'
    + '</w:settings>'
}

function fieldXml(name) {
  return '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>'
    + '<w:r><w:instrText xml:space="preserve"> ' + name + ' </w:instrText></w:r>'
    + '<w:r><w:fldChar w:fldCharType="separate"/></w:r>' + runXml('1')
    + '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
}

function pageInfoXml(kind, text, contentWidth, showPages) {
  const tag = kind === 'header' ? 'hdr' : 'ftr'
  const edge = kind === 'header' ? 'bottom' : 'top'
  const props = ['<w:pStyle w:val="PageInfo"/>',
    '<w:pBdr><w:' + edge + ' w:val="single" w:sz="5" w:color="CDDCE9" w:space="5"/></w:pBdr>']
  let runs = text ? runXml(text) : ''
  if (showPages) {
    if (text) {
      props.push('<w:tabs><w:tab w:val="right" w:pos="' + contentWidth + '"/></w:tabs>')
      runs += '<w:r><w:tab/></w:r>'
    } else {
      props.push('<w:jc w:val="right"/>')
    }
    runs += runXml('第 ') + fieldXml('PAGE') + runXml(' 页，共 ') + fieldXml('NUMPAGES') + runXml(' 页')
  }
  return DECL + '<w:' + tag + ' xmlns:w="' + WORD_NS + '"><w:p><w:pPr>' + props.join('')
    + '</w:pPr>' + runs + '</w:p></w:' + tag + '>'
}

/**
 * @param {object} spec
 * @param {object} options
 * @returns {Buffer}
 */
function buildDocx(spec, options = {}) {
  const font = String(options.font || spec.font || 'Microsoft YaHei')
  const geometry = pageGeometry(spec.page || {})
  const author = String(spec.author || options.author || 'iuniva')
  const title = String(spec.title || '')
  const subtitle = String(spec.subtitle || '')
  const blocks = (Array.isArray(spec.blocks) ? spec.blocks : [])
    .map((block) => (typeof block === 'string' ? { type: 'paragraph', text: block } : block))
    .filter((block) => block && typeof block === 'object')
  const pageParts = []
  if (spec.header) pageParts.push({ id: 'rId4', kind: 'header', text: spec.header })
  if (spec.footer || spec.pageNumbers !== false) {
    pageParts.push({ id: 'rId5', kind: 'footer', text: spec.footer, showPages: spec.pageNumbers !== false })
  }
  const references = pageParts.map(({ id, kind }) => (
    '<w:' + kind + 'Reference w:type="default" r:id="' + id + '"/>'
  )).join('')
  const pageInfoDistance = (margin) => Math.min(720, Math.round(margin * 0.4))
  const body = []
  if (title) body.push(paragraphXml(title, { style: 'Title' }))
  if (subtitle) body.push(paragraphXml(subtitle, { style: 'Subtitle' }))
  for (const block of blocks) body.push(blockXml(block, geometry))
  body.push(
    '<w:sectPr>' + references + '<w:pgSz w:w="' + geometry.width + '" w:h="' + geometry.height + '"'
    + (geometry.landscape ? ' w:orient="landscape"' : '') + '/>'
    + '<w:pgMar w:top="' + geometry.margins.top + '" w:right="' + geometry.margins.right
    + '" w:bottom="' + geometry.margins.bottom + '" w:left="' + geometry.margins.left
    + '" w:header="' + pageInfoDistance(geometry.margins.top) + '" w:footer="' + pageInfoDistance(geometry.margins.bottom) + '" w:gutter="0"/>'
    + '<w:cols w:space="425"/><w:docGrid w:linePitch="312"/></w:sectPr>',
  )
  const documentXml = DECL + '<w:document xmlns:w="' + WORD_NS + '" xmlns:r="' + R_NS + '"><w:body>'
    + body.join('') + '</w:body></w:document>'

  const documentRels = relationshipsXml([
    { id: 'rId1', type: REL.styles, target: 'styles.xml' },
    { id: 'rId2', type: REL.numbering, target: 'numbering.xml' },
    { id: 'rId3', type: REL.settings, target: 'settings.xml' },
    ...pageParts.map(({ id, kind }) => ({ id, type: R_NS + '/' + kind, target: kind + '1.xml' })),
  ])
  const parts = [
    { path: 'word/document.xml', data: documentXml },
    { path: 'word/styles.xml', data: stylesXml(font) },
    { path: 'word/numbering.xml', data: numberingXml() },
    { path: 'word/settings.xml', data: settingsXml() },
    { path: 'word/_rels/document.xml.rels', data: documentRels },
    ...pageParts.map(({ kind, text, showPages }) => ({
      path: 'word/' + kind + '1.xml',
      data: pageInfoXml(kind, text, geometry.contentWidth, showPages),
    })),
    ...docPropsParts('docx', { title, creator: author, createdAt: options.createdAt }, {}),
  ]
  const overrides = [
    { part: '/word/document.xml', type: CT.document },
    { part: '/word/styles.xml', type: CT.styles },
    { part: '/word/numbering.xml', type: CT.numbering },
    { part: '/word/settings.xml', type: CT.settings },
    ...pageParts.map(({ kind }) => ({
      part: '/word/' + kind + '1.xml',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.' + kind + '+xml',
    })),
    { part: '/docProps/core.xml', type: CT.coreProps },
    { part: '/docProps/app.xml', type: CT.extendedProps },
  ]
  return buildPackage(rootRelsXml('word/document.xml'), parts, overrides)
}

function readDocx(packageParts) {
  const files = packageParts
  const mainName = findMainPart(files, /wordprocessingml\.document\.main\+xml/) || 'word/document.xml'
  const raw = files.get(mainName)
  if (!raw) throw new Error('Word 文档内容缺失，请确认文件完整')
  const root = parseXml(raw.toString('utf8'), mainName)
  const body = childNamed(root, 'w:body')
  if (!body) throw new Error('Word 文档正文缺失，请确认文件完整')
  const blocks = []
  for (const node of body.children) {
    if (node.name === 'w:p') {
      const paragraph = readParagraph(node)
      if (paragraph) blocks.push(paragraph)
    } else if (node.name === 'w:tbl') {
      const table = readTable(node)
      if (table) blocks.push(table)
    }
  }
  const markdown = toMarkdown(blocks)
  const paragraphs = blocks.filter((block) => block.type === 'paragraph' || block.type === 'heading').length
  const tables = blocks.filter((block) => block.type === 'table').length
  return {
    format: 'docx',
    title: (blocks.find((block) => block.level === 0) || {}).text || '',
    blocks,
    markdown,
    summary: { paragraphs, tables, blocks: blocks.length },
  }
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

function readParagraph(node) {
  const props = childNamed(node, 'w:pPr')
  const style = props ? attrOf(childNamed(props, 'w:pStyle'), 'w:val') : undefined
  const numbered = Boolean(props && childNamed(props, 'w:numPr'))
  const text = childrenNamed(node, 'w:r').map((run) => textOf(run)).join('').replace(/\s+/g, ' ').trim()
  if (!text) return null
  const heading = /^Heading(\d+)$/.exec(style || '')
  const titleStyle = style === 'Title'
  if (heading) return { type: 'heading', level: Number(heading[1]), text }
  if (titleStyle) return { type: 'heading', level: 0, text }
  return { type: 'paragraph', text, ...(numbered ? { list: true } : {}) }
}

function readTable(node) {
  const rows = childrenNamed(node, 'w:tr').map((row) => (
    childrenNamed(row, 'w:tc').map((cell) => (
      childrenNamed(cell, 'w:p').map((paragraph) => childrenNamed(paragraph, 'w:r').map((run) => textOf(run)).join('')).join(' ')
    ))
  ))
  if (!rows.length) return null
  return { type: 'table', headers: rows[0], rows: rows.slice(1) }
}

function toMarkdown(blocks) {
  const lines = []
  for (const block of blocks) {
    if (block.type === 'heading') {
      lines.push('', '#'.repeat(Math.max(1, Math.min(6, block.level + 1))) + ' ' + block.text, '')
    } else if (block.type === 'paragraph') {
      lines.push((block.list ? '- ' : '') + block.text)
    } else if (block.type === 'table') {
      lines.push('', '| ' + block.headers.join(' | ') + ' |', '| ' + block.headers.map(() => '---').join(' | ') + ' |')
      for (const row of block.rows) lines.push('| ' + row.join(' | ') + ' |')
      lines.push('')
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

function buildFromFiles(files) {
  const parsed = readZip(files)
  return readDocx(parsed)
}

module.exports = { buildDocx, readDocx, buildFromFiles, pageGeometry, WORD_NS, R_NS }
