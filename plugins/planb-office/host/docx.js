'use strict'

/**
 * Word（.docx）生成与读取。
 *
 * 只实现制造文档最常用的结构：标题、段落、项目符号、编号、表格、分页。
 * 样式表里显式定义 Normal / Title / Heading1-3 / ListParagraph / TableGrid，
 * 不依赖 Word 的默认模板，这样换机器打开外观一致。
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
  const size = PAGES[sizeName] || PAGES.A4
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
  } else if (page.margins && MARGINS[String(page.margins)]) {
    const value = MARGINS[String(page.margins)]
    margins = { top: value, right: value, bottom: value, left: value }
  }
  return { width, height, margins, landscape, contentWidth: width - margins.left - margins.right }
}

function runXml(text, format = {}) {
  const props = []
  if (format.bold) props.push('<w:b/>')
  if (format.italic) props.push('<w:i/>')
  if (format.color) props.push('<w:color w:val="' + escapeXml(format.color) + '"/>')
  if (format.size) {
    const half = clampInt(Number(format.size) * 2, 8, 200, 21)
    props.push('<w:sz w:val="' + half + '"/><w:szCs w:val="' + half + '"/>')
  }
  const rPr = props.length ? '<w:rPr>' + props.join('') + '</w:rPr>' : ''
  const lines = String(text ?? '').split('\n')
  return lines.map((line, index) => {
    const breakXml = index > 0 ? '<w:r><w:br/></w:r>' : ''
    return breakXml + '<w:r>' + rPr + '<w:t xml:space="preserve">' + escapeXml(line) + '</w:t></w:r>'
  }).join('')
}

function paragraphXml(text, options = {}) {
  const props = []
  if (options.style) props.push('<w:pStyle w:val="' + options.style + '"/>')
  if (options.numId) {
    props.push('<w:numPr><w:ilvl w:val="' + clampInt(options.level, 0, 2, 0) + '"/><w:numId w:val="' + options.numId + '"/></w:numPr>')
  }
  if (options.spacing) props.push(options.spacing)
  if (options.align && options.align !== 'left') props.push('<w:jc w:val="' + options.align + '"/>')
  const pPr = props.length ? '<w:pPr>' + props.join('') + '</w:pPr>' : ''
  return '<w:p>' + pPr + runXml(text, options) + '</w:p>'
}

function listItems(block) {
  const raw = Array.isArray(block.items) ? block.items : []
  return raw.map((item) => {
    if (item && typeof item === 'object') return { text: String(item.text ?? ''), level: clampInt(item.level, 0, 2, 0) }
    return { text: String(item ?? ''), level: 0 }
  }).filter((item) => item.text.trim())
}

function tableXml(block, geometry, options = {}) {
  const rows = Array.isArray(block.rows) ? block.rows : []
  const headers = Array.isArray(block.headers) ? block.headers : null
  const allRows = headers ? [headers, ...rows] : rows
  const columnCount = allRows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0)
  if (!columnCount) return ''
  const ratios = Array.isArray(block.widths) && block.widths.length === columnCount
    ? block.widths.map((value) => Math.max(0.05, Number(value) || 1))
    : new Array(columnCount).fill(1)
  const ratioSum = ratios.reduce((sum, value) => sum + value, 0)
  const widths = ratios.map((value) => Math.floor((geometry.contentWidth * value) / ratioSum))
  widths[widths.length - 1] = geometry.contentWidth - widths.slice(0, -1).reduce((sum, value) => sum + value, 0)

  const borders = '<w:tblBorders>'
    + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => (
      '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="C9D3E0"/>'
    )).join('')
    + '</w:tblBorders>'
  const tblPr = '<w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="' + geometry.contentWidth + '" w:type="dxa"/>'
    + '<w:jc w:val="center"/>' + borders + '<w:tblLayout w:type="fixed"/>'
    + '<w:tblCellMar><w:top w:w="72" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="72" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar>'
    + '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>'
  const grid = '<w:tblGrid>' + widths.map((width) => '<w:gridCol w:w="' + width + '"/>').join('') + '</w:tblGrid>'

  const rowXml = allRows.map((row, rowIndex) => {
    const cells = Array.isArray(row) ? row : []
    const isHeader = Boolean(headers) && rowIndex === 0
    const trPr = isHeader ? '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'
    const cellXml = widths.map((width, columnIndex) => {
      const value = cells[columnIndex] === undefined || cells[columnIndex] === null ? '' : String(cells[columnIndex])
      const shading = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EAF1FB"/>' : ''
      const align = isHeader ? 'center' : (options.numericColumns && options.numericColumns.has(columnIndex) ? 'right' : null)
      const paragraph = paragraphXml(value, {
        bold: isHeader,
        align,
        spacing: '<w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/>',
      })
      return '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + shading
        + '<w:vAlign w:val="center"/></w:tcPr>' + paragraph + '</w:tc>'
    }).join('')
    return '<w:tr>' + trPr + cellXml + '</w:tr>'
  }).join('')
  return '<w:tbl>' + tblPr + grid + rowXml + '</w:tbl>'
}

function blockXml(block, geometry, options) {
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
  if (type === 'table') {
    const caption = block.caption
      ? paragraphXml(block.caption, {
        italic: true,
        size: 9,
        color: '5B6B7F',
        spacing: '<w:spacing w:before="160" w:after="60"/>',
      })
      : ''
    return caption + tableXml(block, geometry, options)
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
    + '<w:docDefaults><w:rPrDefault><w:rPr>' + fonts + '<w:sz w:val="21"/><w:szCs w:val="21"/>'
    + '<w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="312" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/>'
    + '<w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/></w:pPr>'
    + '<w:rPr><w:b/><w:color w:val="0B1526"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/>'
    + '<w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr>'
    + '<w:rPr><w:color w:val="5B6B7F"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>'
    + ['Heading1', 'Heading2', 'Heading3'].map((id, index) => {
      const size = [32, 28, 24][index]
      const before = [320, 260, 200][index]
      const after = [140, 120, 100][index]
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="heading ' + (index + 1) + '"/>'
        + '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>'
        + '<w:pPr><w:keepNext/><w:spacing w:before="' + before + '" w:after="' + after + '"/><w:outlineLvl w:val="' + index + '"/></w:pPr>'
        + '<w:rPr><w:b/><w:color w:val="1D3E75"/><w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr></w:style>'
    }).join('')
    + '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/>'
    + '<w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/></w:pPr></w:style>'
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
  const numericColumns = new Set()
  for (const block of blocks) {
    if (block && block.type === 'table' && Array.isArray(block.numericColumns)) {
      for (const index of block.numericColumns) numericColumns.add(Number(index))
    }
  }
  const body = []
  if (title) body.push(paragraphXml(title, { style: 'Title' }))
  if (subtitle) body.push(paragraphXml(subtitle, { style: 'Subtitle' }))
  for (const block of blocks) body.push(blockXml(block, geometry, { numericColumns }))
  body.push(
    '<w:sectPr><w:pgSz w:w="' + geometry.width + '" w:h="' + geometry.height + '"'
    + (geometry.landscape ? ' w:orient="landscape"' : '') + '/>'
    + '<w:pgMar w:top="' + geometry.margins.top + '" w:right="' + geometry.margins.right
    + '" w:bottom="' + geometry.margins.bottom + '" w:left="' + geometry.margins.left
    + '" w:header="851" w:footer="992" w:gutter="0"/>'
    + '<w:cols w:space="425"/><w:docGrid w:linePitch="312"/></w:sectPr>',
  )
  const documentXml = DECL + '<w:document xmlns:w="' + WORD_NS + '" xmlns:r="' + R_NS + '"><w:body>'
    + body.join('') + '</w:body></w:document>'

  const documentRels = relationshipsXml([
    { id: 'rId1', type: REL.styles, target: 'styles.xml' },
    { id: 'rId2', type: REL.numbering, target: 'numbering.xml' },
    { id: 'rId3', type: REL.settings, target: 'settings.xml' },
  ])
  const parts = [
    { path: 'word/document.xml', data: documentXml },
    { path: 'word/styles.xml', data: stylesXml(font) },
    { path: 'word/numbering.xml', data: numberingXml() },
    { path: 'word/settings.xml', data: settingsXml() },
    { path: 'word/_rels/document.xml.rels', data: documentRels },
    ...docPropsParts('docx', { title, creator: author, createdAt: options.createdAt }, {}),
  ]
  const overrides = [
    { part: '/word/document.xml', type: CT.document },
    { part: '/word/styles.xml', type: CT.styles },
    { part: '/word/numbering.xml', type: CT.numbering },
    { part: '/word/settings.xml', type: CT.settings },
    { part: '/docProps/core.xml', type: CT.coreProps },
    { part: '/docProps/app.xml', type: CT.extendedProps },
  ]
  return buildPackage(rootRelsXml('word/document.xml'), parts, overrides)
}

function readDocx(packageParts) {
  const files = packageParts
  const mainName = findMainPart(files, /wordprocessingml\.document\.main\+xml/) || 'word/document.xml'
  const raw = files.get(mainName)
  if (!raw) throw new Error('缺少主文档部件：' + mainName)
  const root = parseXml(raw.toString('utf8'), mainName)
  const body = childNamed(root, 'w:body')
  if (!body) throw new Error('document.xml 缺少 w:body')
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
