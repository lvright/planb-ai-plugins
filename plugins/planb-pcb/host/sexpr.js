// KiCad 工程文件共用的 S 表达式解析
// 节点结构：{ name, items }，items 按源文件顺序混排子节点与原子值
// 原子值：带引号字符串与裸符号统一为 string（引号与转义已还原），裸数值为 number

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/

export class SexprError extends Error {
  constructor(message, position, line, column) {
    super(message)
    this.name = 'SexprError'
    this.position = position
    this.line = line
    this.column = column
  }
}

function describePosition(text, position) {
  let line = 1
  let column = 1
  const end = Math.min(position, text.length)
  for (let index = 0; index < end; index += 1) {
    if (text.charCodeAt(index) === 10) {
      line += 1
      column = 1
    } else {
      column += 1
    }
  }
  return { line, column }
}

function failAt(text, placement, message, position) {
  const at = typeof position === 'number' ? position : text.length
  const { line, column } = describePosition(text, at)
  throw new SexprError(`${message}（${placement} 第 ${line} 行第 ${column} 列）`, at, line, column)
}

function isWhitespace(code) {
  return code === 32 || (code >= 9 && code <= 13)
}

function stripBom(source) {
  return source.charCodeAt(0) === 0xfeff ? source.slice(1) : source
}

// 解析全部顶层表达式；正常工程文件只有一个根节点，调试多根内容时用本函数
export function parseSexprAll(input, onAtom, onNode) {
  const text = stripBom(String(input ?? ''))
  const length = text.length
  let index = 0

  const fail = (message, position = index) => failAt(text, 'S 表达式', message, position)

  const skipSpace = () => {
    while (index < length && isWhitespace(text.charCodeAt(index))) index += 1
  }

  const readAtom = (forceString = false) => {
    const start = index
    while (index < length) {
      const code = text.charCodeAt(index)
      if (isWhitespace(code) || code === 40 || code === 41 || code === 34) break
      index += 1
    }
    if (index === start) fail('遇到无法识别的字符')
    const raw = text.slice(start, index)
    if (!forceString && NUMBER_PATTERN.test(raw)) return Number(raw)
    return raw
  }

  const readQuoted = () => {
    const quoteStart = index
    index += 1
    let chunkStart = index
    let result = ''
    while (index < length) {
      const code = text.charCodeAt(index)
      if (code === 34) {
        result += text.slice(chunkStart, index)
        index += 1
        return result
      }
      if (code === 92) {
        result += text.slice(chunkStart, index)
        const next = text[index + 1]
        if (next === undefined) fail('字符串末尾存在未完成的转义', index)
        if (next === '"') result += '"'
        else if (next === '\\') result += '\\'
        else if (next === 'n') result += '\n'
        else if (next === 'r') result += '\r'
        else if (next === 't') result += '\t'
        // 未知转义保留反斜杠，避免静默改写原文件内容
        else result += `\\${next}`
        index += 2
        chunkStart = index
        continue
      }
      index += 1
    }
    fail('字符串缺少结束引号', quoteStart)
    return ''
  }

  const parseNode = (depth) => {
    const openIndex = index
    index += 1
    skipSpace()
    if (index >= length) fail('节点缺少名称', openIndex)
    const first = text.charCodeAt(index)
    if (first === 41) fail('节点缺少名称', index)
    if (first === 40) fail('节点名不能是另一个节点', index)
    if (first === 34) fail('节点名不能是带引号的字符串', index)
    const name = readAtom(true)
    const items = []
    for (;;) {
      skipSpace()
      if (index >= length) fail(`节点 (${name}) 缺少右括号`, openIndex)
      const code = text.charCodeAt(index)
      if (code === 41) {
        index += 1
        break
      }
      if (code === 40) {
        items.push(parseNode(depth + 1))
        continue
      }
      const start = index
      items.push(code === 34 ? readQuoted() : readAtom())
      if (onAtom) onAtom(name, items, start, index)
    }
    const node = { name, items }
    // 与原子回调相同，区间基于去掉 BOM 的文本。仅按需暴露偏移，避免给每个节点附加字段。
    if (onNode) onNode(node, openIndex, index, depth)
    return node
  }

  const roots = []
  for (;;) {
    skipSpace()
    if (index >= length) break
    if (text.charCodeAt(index) !== 40) fail('顶层内容必须以 "(" 开始')
    roots.push(parseNode(0))
  }
  return roots
}

// 解析单个根节点；顶层出现多个表达式时报错，避免调用方误用半个文件
export function parseSexpr(input, onAtom, onNode) {
  const text = stripBom(String(input ?? ''))
  const roots = parseSexprAll(text, onAtom, onNode)
  if (roots.length === 0) failAt(text, 'S 表达式', '内容为空，没有可解析的 S 表达式', 0)
  if (roots.length > 1) {
    failAt(text, 'S 表达式', `存在 ${roots.length} 个顶层表达式，无法确定唯一根节点`, 0)
  }
  return roots[0]
}

export function isNode(value) {
  return Boolean(value) && typeof value === 'object' && typeof value.name === 'string' && Array.isArray(value.items)
}

export function head(node) {
  return isNode(node) ? node.name : null
}

export function nodes(node) {
  if (!isNode(node)) return []
  return node.items.filter((item) => isNode(item))
}

export function children(node, name) {
  if (!isNode(node)) return []
  const result = []
  for (const item of node.items) {
    if (isNode(item) && item.name === name) result.push(item)
  }
  return result
}

// 支持逐级下钻：child(root, 'setup', 'stackup')
export function child(node, ...names) {
  let current = node
  for (const name of names) {
    if (!isNode(current)) return null
    let next = null
    for (const item of current.items) {
      if (isNode(item) && item.name === name) {
        next = item
        break
      }
    }
    if (!next) return null
    current = next
  }
  return current
}

export function atoms(node) {
  if (!isNode(node)) return []
  return node.items.filter((item) => !isNode(item))
}

export function atom(node, index) {
  if (!isNode(node) || index < 0) return null
  let position = 0
  for (const item of node.items) {
    if (isNode(item)) continue
    if (position === index) return item
    position += 1
  }
  return null
}

export function num(node, index) {
  const value = atom(node, index)
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}
