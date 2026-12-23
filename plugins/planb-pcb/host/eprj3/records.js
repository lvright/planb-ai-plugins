/**
 * eprj3 记录层：容器文件（.esch2 / .epcb2 / .epan2）按行解析。
 *
 * 每行是「外层 JSON || 内层 JSON」并以 | 结尾（LF 换行）；DOCHEAD 行开启一个文档。
 * 这里只做机械解析，字段语义见 host/eprj3/vendor/scripts/lib/eprj3.js 与官方格式文档。
 */
import fs from 'node:fs'

/** mil → mm，PCB 记录坐标单位是 mil。 */
export const MIL_MM = 0.0254
/** 原理图记录坐标单位是 10 mil。 */
export const SCH_UNIT_MM = 0.254

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/** 解析一行记录；不合法返回 null（调用方计入 warnings）。 */
export function parseRecordLine(line) {
  const separator = line.indexOf('||')
  if (separator <= 0 || !line.endsWith('|') || line.length < separator + 3) return null
  let head
  try {
    head = JSON.parse(line.slice(0, separator))
  } catch {
    return null
  }
  if (!head || typeof head !== 'object' || typeof head.type !== 'string') return null
  const bodyText = line.slice(separator + 2, -1)
  let body = {}
  if (bodyText.trim()) {
    try {
      body = JSON.parse(bodyText)
    } catch {
      return null
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  return { type: head.type, head, body }
}

/** 读取容器文件，返回记录与无法解析的行数。 */
export function readContainer(file, source) {
  let text = source
  try {
    if (text === undefined) {
      const stat = fs.lstatSync(file)
      if (!stat.isFile() || stat.size > 32 * 1024 * 1024) return { records: [], dropped: 1 }
      text = fs.readFileSync(file, 'utf8')
    }
  } catch {
    return { records: [], dropped: 0 }
  }
  const records = []
  let dropped = 0
  for (const raw of stripBom(text).split('\n')) {
    const line = raw.replace(/\r$/, '').trim()
    if (!line) continue
    const record = parseRecordLine(line)
    if (record) records.push(record)
    else dropped += 1
  }
  return { records, dropped }
}

/** 按 DOCHEAD 切分文档；文档类型取 docType，uuid 取文档头。 */
export function splitDocs(records) {
  const docs = []
  let current = null
  for (const record of records) {
    if (record.type === 'DOCHEAD') {
      current = {
        type: String(record.body.docType || ''),
        uuid: String(record.body.uuid || ''),
        head: record.body,
        records: [],
      }
      docs.push(current)
      continue
    }
    if (!current) {
      current = { type: '', uuid: '', head: {}, records: [] }
      docs.push(current)
    }
    current.records.push(record)
  }
  return docs
}

/**
 * 解析 POLY/PATH 坐标串：[x, y, 'L', x, y, ...]，圆弧只取终点。
 * 返回 [[x, y], ...]，单位与记录一致。
 */
export function parsePath(value) {
  const points = []
  if (!Array.isArray(value)) return points
  // 矩形以左上角定位，正高度沿负 y 轴展开。
  if (value[0] === 'R') {
    const [, x, y, w, h, degrees = 0] = value
    if (![x, y, w, h, degrees].every(Number.isFinite) || !w || !h) return []
    const angle = degrees * Math.PI / 180
    const cos = Math.cos(angle), sin = Math.sin(angle)
    return [[0, 0], [w, 0], [w, -h], [0, -h], [0, 0]].map(([u, v]) => [x + u * cos - v * sin, y + u * sin + v * cos])
  }
  let mode = 'L'
  let buffer = []
  const pushPoints = () => {
    for (let index = 0; index + 1 < buffer.length; index += 2) points.push([buffer[index], buffer[index + 1]])
    buffer = []
  }
  const commandSize = (command) => (command === 'A' ? 7 : command === 'C' ? 6 : 2)
  for (const token of value) {
    if (typeof token === 'string') {
      if (mode === 'L') pushPoints()
      else buffer = []
      mode = token.toUpperCase()
      continue
    }
    if (typeof token !== 'number' || !Number.isFinite(token)) continue
    buffer.push(token)
    if (mode !== 'L' && buffer.length >= commandSize(mode)) {
      points.push([buffer[buffer.length - 2], buffer[buffer.length - 1]])
      buffer = []
    }
  }
  if (mode === 'L') pushPoints()
  return points
}

/** 记录里的数值字段，非法值退回 fallback。 */
export function num(value, fallback = 0) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 记录里的字符串字段。 */
export function text(value) {
  return typeof value === 'string' ? value : ''
}
