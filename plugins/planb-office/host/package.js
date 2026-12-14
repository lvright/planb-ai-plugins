'use strict'

/**
 * OOXML 包级公共部件：`[Content_Types].xml`、关系、核心属性与扩展属性。
 *
 * 三种文档共用这些骨架；格式差异只体现在 Override 列表和 app.xml 的字段上。
 */

const { escapeXml } = require('./xml')
const { writeZip } = require('./zip')

const NS = {
  contentTypes: 'http://schemas.openxmlformats.org/package/2006/content-types',
  relationships: 'http://schemas.openxmlformats.org/package/2006/relationships',
  core: 'http://schemas.openxmlformats.org/package/2006/metadata/core-properties',
  dc: 'http://purl.org/dc/elements/1.1/',
  dcterms: 'http://purl.org/dc/terms/',
  dcmitype: 'http://purl.org/dc/dcmitype/',
  xsi: 'http://www.w3.org/2001/XMLSchema-instance',
  extended: 'http://schemas.openxmlformats.org/officeDocument/2006/extended-properties',
  vt: 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes',
}

const REL = {
  officeDocument: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',
  core: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
  extended: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties',
  styles: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
  numbering: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering',
  settings: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings',
  worksheet: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet',
  sharedStrings: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings',
  slideMaster: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster',
  slideLayout: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout',
  slide: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide',
  theme: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme',
  presProps: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps',
  viewProps: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps',
  tableStyles: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles',
}

const CT = {
  document: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
  styles: 'application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml',
  numbering: 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml',
  settings: 'application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml',
  workbook: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml',
  worksheet: 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml',
  sharedStrings: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml',
  sheetStyles: 'application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml',
  presentation: 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml',
  slide: 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml',
  slideMaster: 'application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml',
  slideLayout: 'application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml',
  theme: 'application/vnd.openxmlformats-officedocument.theme+xml',
  presProps: 'application/vnd.openxmlformats-officedocument.presentationml.presProps+xml',
  viewProps: 'application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml',
  tableStyles: 'application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml',
  coreProps: 'application/vnd.openxmlformats-package.core-properties+xml',
  extendedProps: 'application/vnd.openxmlformats-officedocument.extended-properties+xml',
}

const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

function relationshipsXml(rels) {
  const rows = rels.map((rel) => (
    '<Relationship Id="' + escapeXml(rel.id) + '" Type="' + escapeXml(rel.type) + '" Target="' + escapeXml(rel.target) + '"/>'
  ))
  return DECL + '<Relationships xmlns="' + NS.relationships + '">' + rows.join('') + '</Relationships>'
}

function contentTypesXml(overrides) {
  const rows = overrides.map((item) => (
    '<Override PartName="' + escapeXml(item.part) + '" ContentType="' + escapeXml(item.type) + '"/>'
  ))
  return DECL + '<Types xmlns="' + NS.contentTypes + '">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + rows.join('')
    + '</Types>'
}

function isoNow(date = new Date()) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

function corePropertiesXml(input) {
  const title = input.title ? '<dc:title>' + escapeXml(input.title) + '</dc:title>' : ''
  const creator = input.creator ? '<dc:creator>' + escapeXml(input.creator) + '</dc:creator>' : ''
  const modifiedBy = input.creator ? '<cp:lastModifiedBy>' + escapeXml(input.creator) + '</cp:lastModifiedBy>' : ''
  const created = isoNow(input.createdAt)
  return DECL + '<cp:coreProperties xmlns:cp="' + NS.core + '" xmlns:dc="' + NS.dc
    + '" xmlns:dcterms="' + NS.dcterms + '" xmlns:dcmitype="' + NS.dcmitype
    + '" xmlns:xsi="' + NS.xsi + '">'
    + title + creator + modifiedBy
    + '<dcterms:created xsi:type="dcterms:W3CDTF">' + created + '</dcterms:created>'
    + '<dcterms:modified xsi:type="dcterms:W3CDTF">' + created + '</dcterms:modified>'
    + '</cp:coreProperties>'
}

function appPropertiesXml(kind, extra = {}) {
  const common = '<Application>iuniva</Application>'
    + '<DocSecurity>0</DocSecurity>'
    + '<ScaleCrop>false</ScaleCrop>'
    + '<Company>' + escapeXml(extra.company || '') + '</Company>'
    + '<LinksUpToDate>false</LinksUpToDate>'
    + '<SharedDoc>false</SharedDoc>'
    + '<HyperlinksChanged>false</HyperlinksChanged>'
    + '<AppVersion>16.0000</AppVersion>'
  const specific = kind === 'pptx'
    ? '<PresentationFormat>宽屏</PresentationFormat>'
      + '<Slides>' + Number(extra.slides || 0) + '</Slides>'
      + '<Notes>0</Notes>'
      + '<HiddenSlides>0</HiddenSlides>'
      + '<MMClips>0</MMClips>'
    : ''
  return DECL + '<Properties xmlns="' + NS.extended + '" xmlns:vt="' + NS.vt + '">'
    + common + specific + '</Properties>'
}

/**
 * 组包：先写 [Content_Types].xml 与根关系，再按 parts 顺序写入。
 * @param {string} rootRels 根关系 XML
 * @param {Array<{ path: string, data: Buffer|string }>} parts
 * @param {Array<{ part: string, type: string }>} overrides
 */
function buildPackage(rootRels, parts, overrides) {
  const entries = [
    { name: '[Content_Types].xml', data: Buffer.from(contentTypesXml(overrides), 'utf8') },
    { name: '_rels/.rels', data: Buffer.from(rootRels, 'utf8') },
    ...parts.map((part) => ({ name: part.path, data: Buffer.isBuffer(part.data) ? part.data : Buffer.from(part.data, 'utf8') })),
  ]
  return writeZip(entries)
}

/** 根关系固定为：主文档、核心属性、扩展属性。 */
function rootRelsXml(mainPath) {
  return relationshipsXml([
    { id: 'rId1', type: REL.officeDocument, target: mainPath },
    { id: 'rId2', type: REL.core, target: 'docProps/core.xml' },
    { id: 'rId3', type: REL.extended, target: 'docProps/app.xml' },
  ])
}

function docPropsParts(kind, meta, extra) {
  return [
    { path: 'docProps/core.xml', data: corePropertiesXml(meta) },
    { path: 'docProps/app.xml', data: appPropertiesXml(kind, extra) },
  ]
}

module.exports = {
  NS,
  REL,
  CT,
  DECL,
  relationshipsXml,
  contentTypesXml,
  corePropertiesXml,
  appPropertiesXml,
  buildPackage,
  rootRelsXml,
  docPropsParts,
  isoNow,
  escapeXml,
}
