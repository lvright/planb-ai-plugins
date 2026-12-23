'use strict'

// 只解析包内文字与图表缓存，不加载生成引擎或外部数据源。

const { parseXml, childrenNamed, childNamed, attrOf, descendantsNamed, textOf } = require('./xml')
const { readZip } = require('./zip')

function resolveTarget(baseDir, target) {
  const clean = String(target || '').replace(/\\/g, '/')
  if (!clean || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(clean)) return ''
  const segments = (clean.startsWith('/') ? clean : baseDir + '/' + clean).split('/')
  const out = []
  for (const segment of segments) {
    if (!segment || segment === '.') continue
    if (segment === '..' && !out.length) return ''
    if (segment === '..') out.pop()
    else out.push(segment)
  }
  return out.join('/')
}

function readTargets(files, part, kind) {
  const offset = part.lastIndexOf('/') + 1
  const prefix = part.slice(0, offset)
  const path = prefix + '_rels/' + part.slice(offset) + '.rels'
  const raw = files.get(path)
  const targets = new Map()
  if (!raw) return targets
  const root = parseXml(raw.toString('utf8'), path)
  for (const rel of childrenNamed(root, 'Relationship')) {
    const type = attrOf(rel, 'Type')
    const id = attrOf(rel, 'Id')
    if (!id || (type && !type.endsWith('/' + kind))) continue
    if ((attrOf(rel, 'TargetMode') || 'Internal').toLowerCase() !== 'internal') continue
    const target = resolveTarget(prefix, attrOf(rel, 'Target'))
    if (target) targets.set(id, target)
  }
  return targets
}

function chartPoints(node) {
  const points = new Map()
  for (const point of descendantsNamed(node, 'c:pt')) {
    const index = Number(attrOf(point, 'idx'))
    if (!Number.isSafeInteger(index) || index < 0) continue
    points.set(index, textOf(childNamed(point, 'c:v')))
  }
  return points
}

function chartRows(files, path) {
  const raw = files.get(path)
  if (!raw) return []
  const chart = parseXml(raw.toString('utf8'), path)
  const series = []
  const categories = new Map()
  const indices = new Set()
  for (const item of descendantsNamed(chart, 'c:ser')) {
    const values = childNamed(item, 'c:val')
    if (!values) continue
    const title = textOf(descendantsNamed(childNamed(item, 'c:tx'), 'c:v')[0])
    const points = chartPoints(values)
    series.push({ title: title || '系列 ' + (series.length + 1), points })
    for (const index of points.keys()) indices.add(index)
    for (const [index, label] of chartPoints(childNamed(item, 'c:cat'))) {
      if (label) categories.set(index, label)
      indices.add(index)
    }
  }
  // 缓存可能缺点、乱序或只有首个系列带分类，不能按数组位置拼接，也不按外部声明的点数分配内存。
  if (!indices.size) return []
  if (indices.size * series.length > 1_000_000) throw new Error('图表数据过大，无法展开为表格。')
  const rows = [['分类', ...series.map((item) => item.title)]]
  for (const index of [...indices].sort((a, b) => a - b)) {
    rows.push([categories.get(index) || String(index + 1), ...series.map((item) => item.points.get(index) ?? '')])
  }
  return rows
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

// 按演示顺序取页，保留缺失页的序号，避免编辑时误改后一页。
function presentationInfo(files) {
  const path = findMainPart(files, /presentationml\.presentation\.main\+xml/) || 'ppt/presentation.xml'
  const raw = files.get(path)
  if (!raw) throw new Error('PowerPoint 演示文稿内容缺失，请确认文件完整')
  const root = parseXml(raw.toString('utf8'), path)
  const targets = readTargets(files, path, 'slide')
  const size = childNamed(root, 'p:sldSz')
  const width = Number(attrOf(size, 'cx'))
  const height = Number(attrOf(size, 'cy'))
  const paths = childrenNamed(childNamed(root, 'p:sldIdLst'), 'p:sldId').map((entry) => targets.get(attrOf(entry, 'r:id')))
  return { paths, width, height }
}

function placeholder(node) {
  return childNamed(childNamed(node.children[0], 'p:nvPr'), 'p:ph')
}

function placeholderType(ph) {
  const type = attrOf(ph, 'type') || 'obj'
  if (type === 'ctrTitle') return 'title'
  if (['obj', 'subTitle', 'chart', 'tbl', 'pic', 'dgm'].includes(type)) return 'body'
  return type
}

function slideObjects(root, files, path) {
  const objects = []
  const templates = new Map()
  function template(source, kind) {
    if (!templates.has(kind)) {
      const part = readTargets(files, source, kind).values().next().value
      const raw = files.get(part)
      const tree = raw && childNamed(childNamed(parseXml(raw.toString('utf8'), part), 'p:cSld'), 'p:spTree')
      templates.set(kind, { part, shapes: childrenNamed(tree, 'p:sp').filter(placeholder) })
    }
    return templates.get(kind)
  }
  // 页与版式间按占位符编号匹配，版式与母版间按占位符类型匹配。
  function inheritedTransform(ph) {
    const layout = template(path, 'slideLayout')
    const index = attrOf(ph, 'idx') || '0'
    const shape = layout.shapes.find((item) => (attrOf(placeholder(item), 'idx') || '0') === index)
    if (!shape) return null
    const transform = childNamed(childNamed(shape, 'p:spPr'), 'a:xfrm')
    if (transform) return transform
    const master = template(layout.part, 'slideMaster')
    const type = placeholderType(placeholder(shape))
    const match = master.shapes.find((item) => placeholderType(placeholder(item)) === type)
    return childNamed(childNamed(match, 'p:spPr'), 'a:xfrm')
  }
  function visit(tree, grouped) {
    for (const node of tree?.children || []) {
      const props = childNamed(node.children[0], 'p:cNvPr')
      if (!props) continue
      const id = Number(attrOf(props, 'id'))
      const name = attrOf(props, 'name') || ''
      let type
      if (node.name === 'p:sp') type = childNamed(node, 'p:txBody') ? 'text' : 'shape'
      else if (node.name === 'p:pic') type = 'picture'
      else if (node.name === 'p:grpSp') type = 'group'
      else if (node.name === 'p:cxnSp') type = 'connector'
      else if (node.name === 'p:graphicFrame') {
        const data = childNamed(childNamed(node, 'a:graphic'), 'a:graphicData')
        type = childNamed(data, 'a:tbl') ? 'table' : childNamed(data, 'c:chart') ? 'chart' : 'graphic'
      } else continue
      const propsNode = childNamed(node, type === 'group' ? 'p:grpSpPr' : 'p:spPr')
      const local = childNamed(propsNode, 'a:xfrm') || childNamed(node, 'p:xfrm')
      const ph = !local && !grouped && placeholder(node)
      const transform = local || (ph && inheritedTransform(ph))
      objects.push({ id, name, type, node, props, transform, grouped, inherited: !local && !!transform })
      if (type === 'group') visit(node, true)
    }
  }
  visit(childNamed(childNamed(root, 'p:cSld'), 'p:spTree'), false)
  return objects
}

function inspectObject(object, size) {
  const { id, name, type, node, props, transform, grouped, inherited } = object
  const text = type === 'picture' ? attrOf(props, 'descr') || attrOf(props, 'title') || ''
    : type === 'group' ? '' : descendantsNamed(node, 'a:p').map((p) => (
      descendantsNamed(p, 'a:t').map(textOf).join('')
    )).join('\n')
  const off = childNamed(transform, 'a:off')
  const ext = childNamed(transform, 'a:ext')
  function percent(value, length) {
    // 组内坐标相对组合画布；继承母版的占位符也可能没有本页坐标。
    if (grouped || !Number.isFinite(Number(value)) || !(length > 0)) return null
    return Number((Number(value) * 100 / length).toFixed(4))
  }
  return {
    id, name, type, text, grouped, inherited,
    x: percent(attrOf(off, 'x'), size.width), y: percent(attrOf(off, 'y'), size.height),
    w: percent(attrOf(ext, 'cx'), size.width), h: percent(attrOf(ext, 'cy'), size.height),
  }
}

function readSlide(files, xmlText, name, inspectSize) {
  const root = parseXml(xmlText, name)
  const cSld = childNamed(root, 'p:cSld')
  const spTree = cSld ? childNamed(cSld, 'p:spTree') : null
  const shapes = []
  const tables = []
  if (!spTree) return { title: '', bullets: [], tables, texts: [] }
  const charts = readTargets(files, name, 'chart')
  for (const shape of descendantsNamed(spTree, 'p:sp')) {
    const nv = childNamed(shape, 'p:nvSpPr')
    const props = nv ? childNamed(nv, 'p:cNvPr') : null
    const shapeName = attrOf(props, 'name') || ''
    if (shapeName === 'pb-part') continue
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
  // 未指定替代文字时，生成器会复用已显示的图注或标题。
  const visible = new Set(shapes.map((shape) => shape.paragraphs.join(' ')))
  for (const picture of descendantsNamed(spTree, 'p:pic')) {
    const props = childNamed(childNamed(picture, 'p:nvPicPr'), 'p:cNvPr')
    const description = (attrOf(props, 'descr') || attrOf(props, 'title') || '').trim().replace(/\r?\n/g, ' ')
    if (!description || visible.has(description)) continue
    shapes.push({ type: 'pic', name: 'pb-picture', paragraphs: [description] })
    visible.add(description)
  }
  for (const frame of descendantsNamed(spTree, 'p:graphicFrame')) {
    const graphic = childNamed(frame, 'a:graphic')
    const data = graphic ? childNamed(graphic, 'a:graphicData') : null
    const chart = charts.get(attrOf(childNamed(data, 'c:chart'), 'r:id'))
    if (chart) {
      const rows = chartRows(files, chart)
      if (rows.length) tables.push(rows)
    }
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
    ...(inspectSize ? { objects: slideObjects(root, files, name).map((object) => inspectObject(object, inspectSize)) } : {}),
    title: titleShape ? titleShape.paragraphs.join(' ') : '',
    bullets: bodyShapes.flatMap((shape) => shape.paragraphs),
    tables,
    texts: shapes.flatMap((shape) => shape.paragraphs).concat(tables.flat(2)),
  }
}

function readPptx(files, options = {}) {
  const info = presentationInfo(files)
  const selected = options.slide
  if (selected !== undefined && (!Number.isInteger(selected) || selected < 1 || selected > info.paths.length)) {
    throw new Error('请指定 1 到 ' + info.paths.length + ' 之间的幻灯片页码')
  }
  const slides = []
  for (const [offset, partPath] of info.paths.entries()) {
    const index = offset + 1
    if (selected !== undefined && index !== selected) continue
    const slideRaw = files.get(partPath)
    if (!slideRaw) {
      slides.push({ index, title: '', bullets: [], tables: [], texts: [], missing: true })
      continue
    }
    const parsed = readSlide(files, slideRaw.toString('utf8'), partPath, options.inspect ? info : null)
    slides.push({ index, ...parsed })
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
      const cell = (value) => String(value ?? '').replace(/\r\n?|\n/g, ' ').replace(/\|/g, '\\|')
      lines.push('| ' + Array.from({ length: width }, (_, index) => cell(table[0][index])).join(' | ') + ' |')
      lines.push('| ' + Array.from({ length: width }, () => '---').join(' | ') + ' |')
      for (const row of table.slice(1)) {
        lines.push('| ' + Array.from({ length: width }, (_, index) => cell(row[index])).join(' | ') + ' |')
      }
      lines.push('')
    }
    if (slide.objects?.length) {
      lines.push('### 对象明细（x、y、w、h 均为页面百分比，空值表示无法取得页面坐标）', '')
      for (const object of slide.objects) lines.push('- ' + JSON.stringify(object))
      lines.push('')
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

function buildFromFiles(files, options) {
  const parsed = readZip(files)
  return readPptx(parsed, options)
}

module.exports = { readPptx, buildFromFiles, presentationInfo, slideObjects }
