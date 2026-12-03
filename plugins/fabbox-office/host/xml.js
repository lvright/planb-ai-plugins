'use strict'

/**
 * 极简 XML 工具：转义 + 容错很低的解析器。
 *
 * 只服务 OOXML 的两件事：把生成结果拼成合法 XML；把包内部件读回树做提取与校验。
 * 不追求完整 XML 规范（无 DTD、无外部实体、无命名空间解析），遇到结构错误就地报错，
 * 这样“能解析”本身就是一项结构自检。
 */

/** 编码文本节点与属性值。控制字符会让 Office 拒绝打开，直接丢弃。 */
function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function decodeEntities(value) {
  return String(value ?? '').replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, (match, body) => {
    if (body === 'lt') return '<'
    if (body === 'gt') return '>'
    if (body === 'amp') return '&'
    if (body === 'quot') return '"'
    if (body === 'apos') return "'"
    if (body.startsWith('#x')) return String.fromCodePoint(parseInt(body.slice(2), 16))
    if (body.startsWith('#')) return String.fromCodePoint(parseInt(body.slice(1), 10))
    return match
  })
}

function readName(source, start) {
  let index = start
  while (index < source.length && !/[\s/>=]/.test(source[index])) index += 1
  return source.slice(start, index)
}

/**
 * 解析 XML 为节点树。节点形如 { name, attrs, children, content }，
 * content 保留文本与子节点的原始交错顺序，便于按段落取文字。
 */
function parseXml(source, label = 'xml') {
  if (typeof source !== 'string') throw new Error(label + '：输入不是字符串')
  let text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source
  const root = { name: '#document', attrs: {}, children: [], content: [] }
  const stack = [root]
  let index = 0
  const pushText = (value) => {
    if (!value) return
    const node = stack[stack.length - 1]
    node.content.push(decodeEntities(value))
  }
  while (index < text.length) {
    const lt = text.indexOf('<', index)
    if (lt < 0) {
      pushText(text.slice(index))
      break
    }
    if (lt > index) pushText(text.slice(index, lt))
    if (text.startsWith('<!--', lt)) {
      const end = text.indexOf('-->', lt + 4)
      if (end < 0) throw new Error(label + '：注释未闭合')
      index = end + 3
      continue
    }
    if (text.startsWith('<![CDATA[', lt)) {
      const end = text.indexOf(']]>', lt + 9)
      if (end < 0) throw new Error(label + '：CDATA 未闭合')
      pushText(text.slice(lt + 9, end))
      index = end + 3
      continue
    }
    if (text.startsWith('<?', lt)) {
      const end = text.indexOf('?>', lt + 2)
      if (end < 0) throw new Error(label + '：处理指令未闭合')
      index = end + 2
      continue
    }
    if (text.startsWith('<!', lt)) {
      const end = text.indexOf('>', lt + 2)
      if (end < 0) throw new Error(label + '：声明未闭合')
      index = end + 1
      continue
    }
    if (text.startsWith('</', lt)) {
      const end = text.indexOf('>', lt + 2)
      if (end < 0) throw new Error(label + '：结束标签未闭合')
      const name = text.slice(lt + 2, end).trim()
      const node = stack.pop()
      if (!node || node === root) throw new Error(label + '：多余的结束标签 </' + name + '>')
      if (node.name !== name) throw new Error(label + '：结束标签 </' + name + '> 与 <' + node.name + '> 不匹配')
      index = end + 1
      continue
    }
    let cursor = lt + 1
    const name = readName(text, cursor)
    if (!name) throw new Error(label + '：标签名为空（位置 ' + lt + '）')
    cursor += name.length
    const attrs = {}
    let selfClosing = false
    while (cursor < text.length) {
      while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1
      if (text.startsWith('/>', cursor)) {
        selfClosing = true
        cursor += 2
        break
      }
      if (text[cursor] === '>') {
        cursor += 1
        break
      }
      const attrName = readName(text, cursor)
      if (!attrName) throw new Error(label + '：<' + name + '> 属性名解析失败')
      cursor += attrName.length
      while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1
      if (text[cursor] !== '=') throw new Error(label + '：<' + name + '> 属性 ' + attrName + ' 缺少等号')
      cursor += 1
      while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1
      const quote = text[cursor]
      if (quote !== '"' && quote !== "'") throw new Error(label + '：<' + name + '> 属性 ' + attrName + ' 未加引号')
      const endQuote = text.indexOf(quote, cursor + 1)
      if (endQuote < 0) throw new Error(label + '：<' + name + '> 属性 ' + attrName + ' 未闭合')
      attrs[attrName] = decodeEntities(text.slice(cursor + 1, endQuote))
      cursor = endQuote + 1
    }
    const node = { name, attrs, children: [], content: [] }
    stack[stack.length - 1].children.push(node)
    stack[stack.length - 1].content.push(node)
    if (!selfClosing) stack.push(node)
    index = cursor
  }
  if (stack.length !== 1) throw new Error(label + '：仍有未闭合标签 <' + stack[stack.length - 1].name + '>')
  if (root.children.length !== 1) throw new Error(label + '：根节点数量为 ' + root.children.length)
  return root.children[0]
}

function childrenNamed(node, name) {
  return node && Array.isArray(node.children) ? node.children.filter((child) => child.name === name) : []
}

function childNamed(node, name) {
  const list = childrenNamed(node, name)
  return list.length ? list[0] : null
}

function attrOf(node, name) {
  return node && node.attrs && typeof node.attrs[name] === 'string' ? node.attrs[name] : undefined
}

function textOf(node) {
  if (!node) return ''
  let out = ''
  for (const item of node.content || []) {
    out += typeof item === 'string' ? item : textOf(item)
  }
  return out
}

function descendantsNamed(node, name, out = []) {
  if (!node || !Array.isArray(node.children)) return out
  for (const child of node.children) {
    if (child.name === name) out.push(child)
    descendantsNamed(child, name, out)
  }
  return out
}

module.exports = { escapeXml, decodeEntities, parseXml, childrenNamed, childNamed, attrOf, textOf, descendantsNamed }
