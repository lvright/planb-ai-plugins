'use strict'

const { parseXml, childNamed, descendantsNamed, textOf, escapeXml } = require('./xml')
const { readZip, writeZip } = require('./zip')
const { presentationInfo, slideObjects } = require('./pptx-read')

const POSITION = ['x', 'y', 'w', 'h']
const FORMAT = ['fontSize', 'color', 'bold', 'italic']
const FIELDS = new Set(['slide', 'id', 'find', 'replace', ...POSITION, ...FORMAT])
const FILLS = new Set(['a:noFill', 'a:solidFill', 'a:gradFill', 'a:blipFill', 'a:pattFill', 'a:grpFill'])

function validateEdit(edit) {
  if (!Number.isInteger(edit?.slide) || edit.slide < 1) throw new Error('需要从 1 开始的页码 slide')
  const unknown = Object.keys(edit).find((key) => !FIELDS.has(key))
  if (unknown) throw new Error('无法识别的修改项：' + unknown)
  const format = FORMAT.some((key) => edit[key] !== undefined)
  const move = POSITION.some((key) => edit[key] !== undefined)
  if (move || format || edit.id !== undefined) {
    if (!Number.isInteger(edit.id) || edit.id < 0) throw new Error('请用 inspect 获取目标对象的数字 id')
  }
  if (edit.find !== undefined || edit.replace !== undefined) {
    if (typeof edit.find !== 'string' || !edit.find || typeof edit.replace !== 'string') {
      throw new Error('请同时提供非空 find 与字符串 replace')
    }
    if (/[\r\n]/.test(edit.find) || /[\u0000-\u0008\u000A-\u001F\uFFFE\uFFFF]/.test(edit.replace)) {
      throw new Error('只能在单行内替换文字，不能写入换行或控制字符')
    }
  } else if (!move && !format) throw new Error('没有指定文字、位置或样式修改')
  for (const key of POSITION) {
    const value = edit[key]
    if (value === undefined) continue
    if (!Number.isFinite(value) || value < 0 || value > 100 || ((key === 'w' || key === 'h') && !value)) {
      throw new Error('位置与尺寸应为 0 到 100 的百分比，宽度和高度必须大于 0')
    }
  }
  if (edit.fontSize !== undefined && (!Number.isFinite(edit.fontSize) || edit.fontSize < 1 || edit.fontSize > 4000)) {
    throw new Error('字号 fontSize 应为 1 到 4000 磅')
  }
  if (edit.color !== undefined && (typeof edit.color !== 'string' || !/^#?[a-f\d]{6}$/i.test(edit.color))) {
    throw new Error('文字颜色应为六位十六进制色值')
  }
  for (const key of ['bold', 'italic']) {
    if (edit[key] !== undefined && typeof edit[key] !== 'boolean') throw new Error(key + ' 必须是布尔值')
  }
  return { move, format }
}

function element(name, attrs = {}, children = []) {
  return { name, attrs, children, content: children.slice() }
}

function serialize(node) {
  if (typeof node === 'string') return escapeXml(node)
  const attrs = Object.entries(node.attrs).map(([key, value]) => ' ' + key + '="' + escapeXml(value) + '"').join('')
  const start = '<' + node.name + attrs
  return node.content.length ? start + '>' + node.content.map(serialize).join('') + '</' + node.name + '>' : start + '/>'
}

// 用已解析的节点确定编辑目标，原串只用于定位边界。保留未选部件、扩展标记、注释与空白。
function patchSlide(source, root, changes) {
  const patches = []
  const tags = source.matchAll(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([^\s/>]+)(?:"[^"]*"|'[^']*'|[^"'>])*>/g)
  function nextTag() {
    let tag
    do { tag = tags.next().value } while (tag && !tag[2])
    return tag
  }
  function visit(node) {
    const start = nextTag()
    if (start?.[2] !== node.name || start[1]) throw new Error('无法定位原始页面 XML 节点')
    let end = start
    if (!start[0].endsWith('/>')) {
      for (const child of node.children) visit(child)
      end = nextTag()
      if (end?.[2] !== node.name || !end[1]) throw new Error('无法定位页面 XML 节点末尾')
    }
    if (changes.has(node)) {
      const xml = (node.prefix ? serialize(node.prefix) : '') + serialize(node)
      patches.push({ start: start.index, end: end.index + end[0].length, xml })
    }
  }
  visit(root)
  const output = []
  let cursor = 0
  for (const patch of patches) {
    output.push(source.slice(cursor, patch.start), patch.xml)
    cursor = patch.end
  }
  return Buffer.from(output.join('') + source.slice(cursor))
}

// 替换词跨相邻文字片段时，按原片段的字符容量分配，超出的文字保留最后一段样式。
function replaceRuns(nodes, edit, changes, budget) {
  const source = nodes.map(textOf).join('')
  let index = source.indexOf(edit.find)
  if (index < 0) return 0
  const parts = nodes.map(() => [])
  let count = 0
  let run = 0
  let end = textOf(nodes[0]).length
  let cursor = 0
  function transfer(limit, replacement) {
    let offset = 0
    while (cursor < limit) {
      while (cursor === end) end += textOf(nodes[++run]).length
      const stop = Math.min(end, limit)
      const chunk = source.slice(cursor, stop)
      if (replacement === undefined) parts[run].push(chunk)
      else {
        const length = stop === limit ? replacement.length : [...chunk].length
        parts[run].push(replacement.slice(offset, offset + length).join(''))
        offset += length
      }
      cursor = stop
    }
  }
  const replacement = [...edit.replace]
  while (index >= 0) {
    budget.remaining -= edit.replace.length
    if (budget.remaining < 0) throw new Error('替换后的文字过长，请缩小修改范围')
    transfer(index)
    transfer(index + edit.find.length, replacement)
    count++
    index = source.indexOf(edit.find, cursor)
  }
  transfer(source.length)
  nodes.forEach((node, i) => {
    const text = parts[i].join('')
    if (text === textOf(node)) return
    node.content = [text]
    if (/^\s|\s$/.test(text)) node.attrs['xml:space'] = 'preserve'
    changes.add(node)
  })
  return count
}

function replaceText(object, edit, changes, budget) {
  if (object.type !== 'text' && object.type !== 'table') return 0
  let count = 0
  for (const paragraph of descendantsNamed(object.node, 'a:p')) {
    let nodes = []
    for (const item of paragraph.children) {
      const text = item.name === 'a:r' && childNamed(item, 'a:t')
      if (text) nodes.push(text)
      else if (nodes.length) {
        // 显式换行和动态字段不能当作普通连续文字。
        count += replaceRuns(nodes, edit, changes, budget)
        nodes = []
      }
    }
    if (nodes.length) count += replaceRuns(nodes, edit, changes, budget)
  }
  return count
}

function applyFormat(object, edit, changes) {
  const body = childNamed(object.node, 'p:txBody')
  const runs = descendantsNamed(body, 'a:r')
  if (!runs.length) throw new Error('该文本框没有可设置样式的普通文字')
  for (const run of runs) {
    let props = childNamed(run, 'a:rPr')
    if (!props) {
      props = run.pendingProps ||= element('a:rPr')
      // 缺少样式时在原文字节点前插入，原树的节点顺序仍可定位。
      const text = childNamed(run, 'a:t')
      if (!text) throw new Error('文本片段缺少文字节点')
      text.prefix = props
      changes.add(text)
    } else changes.add(props)
    if (edit.fontSize !== undefined) props.attrs.sz = String(Math.round(edit.fontSize * 100))
    if (edit.bold !== undefined) props.attrs.b = edit.bold ? '1' : '0'
    if (edit.italic !== undefined) props.attrs.i = edit.italic ? '1' : '0'
    if (edit.color !== undefined) {
      const fill = element('a:solidFill', {}, [element('a:srgbClr', { val: edit.color.replace(/^#/, '').toUpperCase() })])
      props.content = props.content.filter((entry) => !FILLS.has(entry.name))
      const line = props.content.findIndex((entry) => entry.name === 'a:ln')
      props.content.splice(line + 1, 0, fill)
    }
  }
}

function applyPosition(object, edit, size, changes) {
  if (object.grouped) throw new Error('组合内对象使用局部坐标，暂不支持移动或缩放')
  if (!(size.width > 0 && size.height > 0)) throw new Error('无法读取页面宽高')
  if (object.inherited && !object.localOverride) {
    const props = childNamed(object.node, 'p:spPr')
    if (!props) throw new Error('占位符缺少形状属性，无法移动')
    // 母版可能被多页和多个占位符共用，复制变换到本页，禁止反写共享对象。
    const inherited = object.transform
    const children = inherited.children.map((item) => element(item.name, { ...item.attrs }))
    object.transform = element('a:xfrm', { ...inherited.attrs }, children)
    object.localOverride = true
    props.content.unshift(object.transform)
    changes.add(props)
  }
  const off = childNamed(object.transform, 'a:off')
  const ext = childNamed(object.transform, 'a:ext')
  if (!off || !ext) throw new Error('无法取得该对象的位置和尺寸，请先检查版式与母版中的占位符')
  for (const [position, dimension, length] of [['x', 'w', size.width], ['y', 'h', size.height]]) {
    if (edit[position] === undefined && edit[dimension] === undefined) continue
    const attr = 'c' + position
    if (edit[position] !== undefined) off.attrs[position] = String(Math.round(edit[position] * length / 100))
    if (edit[dimension] !== undefined) ext.attrs[attr] = String(Math.round(edit[dimension] * length / 100))
    const at = Number(off.attrs[position])
    const span = Number(ext.attrs[attr])
    if (!(at >= 0 && span > 0 && at + span <= length)) throw new Error('修改后的文本框超出页面范围，请调整位置或尺寸')
  }
  if (!object.localOverride) {
    changes.add(off)
    changes.add(ext)
  }
}

function editPptx(buffer, edits) {
  if (!Array.isArray(edits) || !edits.length) throw new Error('至少需要一个 PPT 修改项')
  const files = readZip(buffer)
  const info = presentationInfo(files)
  const pages = new Map()
  const touched = new Set()
  const budget = { remaining: 8 * 1024 * 1024 }
  let replacements = 0
  for (const edit of edits) {
    const { move, format } = validateEdit(edit)
    const path = info.paths[edit.slide - 1]
    if (!path || !files.has(path)) throw new Error('找不到第 ' + edit.slide + ' 页')
    if (!pages.has(path)) {
      const source = files.get(path).toString('utf8')
      const root = parseXml(source, path)
      pages.set(path, { source, root, objects: slideObjects(root, files, path), changes: new Set() })
    }
    const { objects, changes } = pages.get(path)
    const selected = edit.id === undefined ? objects : objects.filter((object) => object.id === edit.id)
    if (edit.id !== undefined && selected.length !== 1) throw new Error('第 ' + edit.slide + ' 页无法唯一定位对象 ' + edit.id)
    if (edit.find !== undefined) {
      let matches = 0
      for (const object of selected) {
        const count = replaceText(object, edit, changes, budget)
        if (count) touched.add(object)
        matches += count
      }
      if (!matches) throw new Error('第 ' + edit.slide + ' 页指定范围内没有匹配的可编辑文字')
      replacements += matches
    }
    if (move || format) {
      const object = selected[0]
      if (object.type !== 'text') throw new Error('仅可对原生文本框设置位置和文字样式')
      if (move) applyPosition(object, edit, info, changes)
      if (format) applyFormat(object, edit, changes)
      touched.add(object)
    }
  }
  for (const [path, page] of pages) files.set(path, patchSlide(page.source, page.root, page.changes))
  const output = writeZip(Array.from(files, ([name, data]) => ({ name, data })))
  return { buffer: output, slides: pages.size, objects: touched.size, replacements }
}

module.exports = { editPptx }
