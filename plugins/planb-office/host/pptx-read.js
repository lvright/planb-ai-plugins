'use strict'

/**
 * PowerPoint 读取：从 .pptx 包提取每页的标题、要点与表格文字。
 *
 * 只依赖包内 XML 解析器，不加载生成引擎；用于 office_read 与生成后自检。
 */

const { parseXml, childrenNamed, childNamed, attrOf, descendantsNamed, textOf } = require('./xml')
const { readZip } = require('./zip')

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

function readSlide(xmlText, name) {
  const root = parseXml(xmlText, name)
  const cSld = childNamed(root, 'p:cSld')
  const spTree = cSld ? childNamed(cSld, 'p:spTree') : null
  const shapes = []
  const tables = []
  if (!spTree) return { title: '', bullets: [], tables, texts: [] }
  for (const shape of childrenNamed(spTree, 'p:sp')) {
    const nv = childNamed(shape, 'p:nvSpPr')
    const props = nv ? childNamed(nv, 'p:cNvPr') : null
    const shapeName = attrOf(props, 'name') || ''
    const ph = nv ? childNamed(childNamed(nv, 'p:nvPr'), 'p:ph') : null
    const type = ph ? attrOf(ph, 'type') || 'body' : ''
    const body = childNamed(shape, 'p:txBody')
    if (!body) continue
    const paragraphs = childrenNamed(body, 'a:p').map((paragraph) => (
      descendantsNamed(paragraph, 'a:t').map((node) => textOf(node)).join('').trim()
    )).filter(Boolean)
    if (!paragraphs.length) continue
    shapes.push({ type, name: shapeName, paragraphs })
  }
  for (const frame of childrenNamed(spTree, 'p:graphicFrame')) {
    const graphic = childNamed(frame, 'a:graphic')
    const data = graphic ? childNamed(graphic, 'a:graphicData') : null
    const table = data ? childNamed(data, 'a:tbl') : null
    if (!table) continue
    const rows = childrenNamed(table, 'a:tr').map((row) => (
      childrenNamed(row, 'a:tc').map((cell) => {
        const body = childNamed(cell, 'a:txBody')
        if (!body) return ''
        return childrenNamed(body, 'a:p').map((paragraph) => (
          descendantsNamed(paragraph, 'a:t').map((node) => textOf(node)).join('')
        )).join(' ').trim()
      })
    )).filter((row) => row.length)
    if (rows.length) tables.push(rows)
  }
  const named = (value) => shapes.find((shape) => shape.name === value)
  const titleShape = named('pb-title')
    || shapes.find((shape) => shape.type === 'title' || shape.type === 'ctrTitle')
    || shapes.find((shape) => !shape.name.startsWith('pb-'))
  const bodyShapes = shapes.filter((shape) => shape !== titleShape && !/^pb-(kicker|footer|page)$/.test(shape.name))
  return {
    title: titleShape ? titleShape.paragraphs[0] : '',
    bullets: bodyShapes.flatMap((shape) => shape.paragraphs),
    tables,
    texts: shapes.flatMap((shape) => shape.paragraphs).concat(tables.flat(2)),
  }
}

/**
 * 按 presentation 的 sldIdLst 顺序读取幻灯片。
 */
function readPptx(files) {
  const presentationPath = findMainPart(files, /presentationml\.presentation\.main\+xml/) || 'ppt/presentation.xml'
  const raw = files.get(presentationPath)
  if (!raw) throw new Error('缺少演示文稿部件：' + presentationPath)
  const baseDir = presentationPath.includes('/') ? presentationPath.slice(0, presentationPath.lastIndexOf('/')) : ''
  const root = parseXml(raw.toString('utf8'), presentationPath)
  const relsPath = (baseDir ? baseDir + '/' : '') + '_rels/' + presentationPath.split('/').pop() + '.rels'
  const relsRaw = files.get(relsPath)
  const relTargets = new Map()
  if (relsRaw) {
    const rels = parseXml(relsRaw.toString('utf8'), relsPath)
    for (const rel of childrenNamed(rels, 'Relationship')) relTargets.set(attrOf(rel, 'Id'), attrOf(rel, 'Target'))
  }
  const slides = []
  const sldIdLst = childNamed(root, 'p:sldIdLst')
  for (const entry of sldIdLst ? childrenNamed(sldIdLst, 'p:sldId') : []) {
    const target = relTargets.get(attrOf(entry, 'r:id'))
    if (!target) continue
    const partPath = resolveTarget(baseDir, target)
    const slideRaw = files.get(partPath)
    if (!slideRaw) {
      slides.push({ index: slides.length + 1, title: '', bullets: [], tables: [], texts: [], missing: true })
      continue
    }
    const parsed = readSlide(slideRaw.toString('utf8'), partPath)
    slides.push({ index: slides.length + 1, ...parsed })
  }
  const markdown = toMarkdown(slides)
  return {
    format: 'pptx',
    slides,
    markdown,
    summary: {
      slides: slides.length,
      bullets: slides.reduce((sum, slide) => sum + slide.bullets.length, 0),
      tables: slides.reduce((sum, slide) => sum + (slide.tables ? slide.tables.length : 0), 0),
    },
  }
}

function toMarkdown(slides) {
  const lines = []
  for (const slide of slides) {
    lines.push('## 第 ' + slide.index + ' 页' + (slide.title ? '：' + slide.title : ''), '')
    if (slide.missing) lines.push('（部件缺失）', '')
    for (const bullet of slide.bullets) lines.push('- ' + bullet)
    if (slide.bullets.length) lines.push('')
    for (const table of slide.tables || []) {
      const width = table.reduce((max, row) => Math.max(max, row.length), 0)
      const cell = (value) => String(value || '').replace(/\|/g, '\\|')
      lines.push('| ' + Array.from({ length: width }, (_, index) => cell(table[0][index])).join(' | ') + ' |')
      lines.push('| ' + Array.from({ length: width }, () => '---').join(' | ') + ' |')
      for (const row of table.slice(1)) {
        lines.push('| ' + Array.from({ length: width }, (_, index) => cell(row[index])).join(' | ') + ' |')
      }
      lines.push('')
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

function buildFromFiles(files) {
  const parsed = readZip(files)
  return readPptx(parsed)
}

module.exports = { readPptx, buildFromFiles }
