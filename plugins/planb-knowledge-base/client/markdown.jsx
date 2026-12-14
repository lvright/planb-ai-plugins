import React, { useMemo } from 'react'

/**
 * 极简 Markdown 渲染器（输出 React 节点，不拼 HTML 字符串，因此没有 XSS 面）。
 * 支持：标题 / 粗体 / 斜体 / 行内代码 / 代码块 / 有序无序列表 / 引用 / 表格 / 分隔线 / 安全链接。
 * 段落内的软换行保留为 <br/>：分段文本常常是“标题 + 多行条目”的结构，保留换行更接近原文。
 */

const SAFE_LINK = /^(https?:\/\/|mailto:)/i
const HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/
const UL = /^\s*[-*+]\s+(.*)$/
const OL = /^\s*(\d+)[.)]\s+(.*)$/
const HEADING = /^(#{1,6})\s+(.*)$/
const QUOTE = /^>\s?(.*)$/

function renderInline(text, keyBase, citeMarks = false) {
  const input = String(text || '')
  const out = []
  let buffer = ''
  let index = 0
  let seq = 0

  const flush = () => {
    if (buffer) {
      out.push(buffer)
      buffer = ''
    }
  }

  while (index < input.length) {
    const char = input[index]

    // `行内代码`
    if (char === '`') {
      const end = input.indexOf('`', index + 1)
      if (end > index + 1) {
        flush()
        out.push(<code key={keyBase + '-c' + (seq += 1)}>{input.slice(index + 1, end)}</code>)
        index = end + 1
        continue
      }
    }

    // **粗体** / __粗体__
    if (input.startsWith('**', index) || input.startsWith('__', index)) {
      const mark = input.slice(index, index + 2)
      const end = input.indexOf(mark, index + 2)
      if (end > index + 2) {
        flush()
        out.push(
          <strong key={keyBase + '-b' + (seq += 1)}>
            {renderInline(input.slice(index + 2, end), keyBase + '-b' + seq, citeMarks)}
          </strong>,
        )
        index = end + 2
        continue
      }
    }

    // [1] 引用标记（答案里高亮成小徽标）
    if (citeMarks && char === '[') {
      const cite = /^\[(\d{1,3})\]/.exec(input.slice(index))
      if (cite) {
        flush()
        out.push(
          <span key={keyBase + '-n' + (seq += 1)} className="fkb-cite-mark">
            {cite[0]}
          </span>,
        )
        index += cite[0].length
        continue
      }
    }

    // [文字](链接)，只放行 http/https/mailto
    if (char === '[') {
      const labelEnd = input.indexOf('](', index)
      const hrefEnd = labelEnd > -1 ? input.indexOf(')', labelEnd + 2) : -1
      if (labelEnd > index && hrefEnd > labelEnd) {
        const label = input.slice(index + 1, labelEnd)
        const href = input.slice(labelEnd + 2, hrefEnd).trim()
        if (SAFE_LINK.test(href)) {
          flush()
          out.push(
            <a key={keyBase + '-a' + (seq += 1)} href={href} target="_blank" rel="noreferrer noopener">
              {renderInline(label, keyBase + '-a' + seq, citeMarks)}
            </a>,
          )
          index = hrefEnd + 1
          continue
        }
      }
    }

    // *斜体* / _斜体_
    if (char === '*' || char === '_') {
      const end = input.indexOf(char, index + 1)
      if (end > index + 1) {
        const inner = input.slice(index + 1, end)
        if (!/^\s|\s$/.test(inner)) {
          flush()
          out.push(<em key={keyBase + '-i' + (seq += 1)}>{renderInline(inner, keyBase + '-i' + seq, citeMarks)}</em>)
          index = end + 1
          continue
        }
      }
    }

    buffer += char
    index += 1
  }

  flush()
  return out
}

function splitRow(line) {
  return line
    .replace(/^\s*\|/, '')
    .replace(/\|\s*$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function isDividerRow(line) {
  if (!line || !line.includes('-')) return false
  const cells = splitRow(line)
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell))
}

function parseBlocks(source, citeMarks = false) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let index = 0
  let key = 0

  while (index < lines.length) {
    const line = lines[index]

    // 代码块
    if (/^```/.test(line)) {
      const body = []
      index += 1
      while (index < lines.length && !/^```/.test(lines[index])) {
        body.push(lines[index])
        index += 1
      }
      index += 1
      blocks.push(
        <pre key={'pre' + (key += 1)} className="fkb-md-pre">
          <code>{body.join('\n')}</code>
        </pre>,
      )
      continue
    }

    if (!line.trim()) {
      index += 1
      continue
    }

    if (HR.test(line)) {
      blocks.push(<hr key={'hr' + (key += 1)} className="fkb-md-hr" />)
      index += 1
      continue
    }

    // 表格：本行含 |，下一行是分隔行
    if (line.includes('|') && index + 1 < lines.length && isDividerRow(lines[index + 1])) {
      const head = splitRow(line)
      const rows = []
      index += 2
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(splitRow(lines[index]))
        index += 1
      }
      blocks.push(
        <div key={'tbl' + (key += 1)} className="fkb-md-table-wrap">
          <table className="fkb-md-table">
            <thead>
              <tr>
                {head.map((cell, cellIndex) => (
                  <th key={'th' + cellIndex}>{renderInline(cell, 'th' + cellIndex, citeMarks)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={'tr' + rowIndex}>
                  {head.map((_, cellIndex) => (
                    <td key={'td' + cellIndex}>{renderInline(row[cellIndex] || '', 'td' + rowIndex + '-' + cellIndex, citeMarks)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // 标题：h1→h3、h2→h4…最大 h6，避免在抽屉里字重过大
    const heading = HEADING.exec(line)
    if (heading) {
      const level = Math.min(6, heading[1].length + 2)
      const Tag = 'h' + level
      blocks.push(
        <Tag key={'h' + (key += 1)} className={'fkb-md-h fkb-md-h' + level}>
          {renderInline(heading[2], 'h' + key, citeMarks)}
        </Tag>,
      )
      index += 1
      continue
    }

    // 引用
    if (QUOTE.test(line)) {
      const body = []
      while (index < lines.length && QUOTE.test(lines[index])) {
        body.push(QUOTE.exec(lines[index])[1])
        index += 1
      }
      blocks.push(
        <blockquote key={'q' + (key += 1)} className="fkb-md-quote">
          {parseBlocks(body.join('\n'), citeMarks)}
        </blockquote>,
      )
      continue
    }

    // 无序列表
    if (UL.test(line)) {
      const items = []
      while (index < lines.length && UL.test(lines[index])) {
        items.push(UL.exec(lines[index])[1])
        index += 1
      }
      blocks.push(
        <ul key={'ul' + (key += 1)} className="fkb-md-ul">
          {items.map((item, itemIndex) => (
            <li key={'li' + itemIndex}>{renderInline(item, 'ul' + itemIndex, citeMarks)}</li>
          ))}
        </ul>,
      )
      continue
    }

    // 有序列表
    if (OL.test(line)) {
      const items = []
      while (index < lines.length && OL.test(lines[index])) {
        items.push(OL.exec(lines[index])[2])
        index += 1
      }
      blocks.push(
        <ol key={'ol' + (key += 1)} className="fkb-md-ol">
          {items.map((item, itemIndex) => (
            <li key={'li' + itemIndex}>{renderInline(item, 'ol' + itemIndex, citeMarks)}</li>
          ))}
        </ol>,
      )
      continue
    }

    // 段落：合并连续非空行，行间用 <br/> 保留原换行
    const paragraph = []
    while (index < lines.length && lines[index].trim() && !HEADING.test(lines[index]) && !UL.test(lines[index]) && !OL.test(lines[index]) && !QUOTE.test(lines[index]) && !HR.test(lines[index]) && !/^```/.test(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    const paragraphKey = 'p' + (key += 1)
    blocks.push(
      <p key={paragraphKey} className="fkb-md-p">
        {paragraph.map((text, lineIndex) => (
          <React.Fragment key={paragraphKey + '-' + lineIndex}>
            {lineIndex ? <br /> : null}
            {renderInline(text, paragraphKey + '-' + lineIndex, citeMarks)}
          </React.Fragment>
        ))}
      </p>,
    )
  }

  return blocks
}

export function Markdown({ text, className = '', citeMarks = false }) {
  const blocks = useMemo(() => parseBlocks(text, citeMarks), [text, citeMarks])
  return <div className={'fkb-md ' + className}>{blocks}</div>
}
