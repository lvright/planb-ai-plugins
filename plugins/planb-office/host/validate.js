'use strict'

/**
 * OOXML 包结构校验：不渲染、不打开 Office，只检查“文件是否自洽”。
 *
 * 覆盖四类最容易导致“打不开/提示修复”的问题：ZIP 损坏、XML 不成形、
 * [Content_Types].xml 漏声明、关系目标缺失。它不能判断版式好不好看，
 * 但能保证交付出去的文件结构成立。
 */

const { listZip, readZip } = require('./zip')
const { parseXml, childrenNamed, attrOf } = require('./xml')

const MAIN_TYPES = [
  { format: 'docx', pattern: /wordprocessingml\.document\.main\+xml$/ },
  { format: 'xlsx', pattern: /spreadsheetml\.sheet\.main\+xml$/ },
  { format: 'pptx', pattern: /presentationml\.presentation\.main\+xml$/ },
]

function dirOf(partPath) {
  const index = partPath.lastIndexOf('/')
  return index >= 0 ? partPath.slice(0, index) : ''
}

function resolveTarget(sourceDir, target) {
  if (/^[a-z]+:/i.test(target)) return null
  const raw = target.startsWith('/') ? target.slice(1) : (sourceDir ? sourceDir + '/' + target : target)
  const out = []
  for (const segment of raw.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue
    if (segment === '..') out.pop()
    else out.push(segment)
  }
  return out.join('/')
}

/** 由 .rels 部件路径推出它描述的主体部件。 */
function sourceOfRels(relsPath) {
  if (relsPath === '_rels/.rels') return ''
  const match = /^(.*)\/_rels\/([^/]+)\.rels$/.exec(relsPath)
  if (!match) return null
  return match[1] + '/' + match[2]
}

function contentTypeFor(part, defaults, overrides) {
  if (overrides.has(part)) return overrides.get(part)
  const dot = part.lastIndexOf('.')
  if (dot < 0) return null
  return defaults.get(part.slice(dot + 1).toLowerCase()) || null
}

/**
 * @param {Buffer} buffer
 * @returns {{ ok: boolean, format: string|null, errors: string[], warnings: string[], stats: object }}
 */
function validatePackage(buffer) {
  const errors = []
  const warnings = []
  let entries
  let files
  try {
    entries = listZip(buffer)
    files = readZip(buffer)
  } catch {
    return { ok: false, format: null, errors: ['文件内容无法读取，可能已损坏或不是有效的 Office 文档'], warnings, stats: { parts: 0 } }
  }
  const names = entries.map((entry) => entry.name)
  const duplicates = names.filter((name, index) => names.indexOf(name) !== index)
  if (duplicates.length) errors.push('文件内部条目重复：' + Array.from(new Set(duplicates)).join('、'))

  const contentTypesRaw = files.get('[Content_Types].xml')
  let defaults = new Map()
  let overrides = new Map()
  let format = null
  if (!contentTypesRaw) {
    errors.push('缺少内容类型声明')
  } else {
    try {
      const root = parseXml(contentTypesRaw.toString('utf8'), '[Content_Types].xml')
      for (const node of childrenNamed(root, 'Default')) {
        const extension = String(attrOf(node, 'Extension') || '').toLowerCase()
        const type = attrOf(node, 'ContentType')
        if (extension && type) defaults.set(extension, type)
      }
      for (const node of childrenNamed(root, 'Override')) {
        const part = String(attrOf(node, 'PartName') || '').replace(/^\//, '')
        const type = attrOf(node, 'ContentType')
        if (part && type) overrides.set(part, type)
      }
      for (const item of MAIN_TYPES) {
        for (const type of overrides.values()) {
          if (item.pattern.test(type)) {
            format = item.format
            break
          }
        }
        if (format) break
      }
    } catch {
      errors.push('内容类型声明无法读取')
    }
  }

  const rootRelsRaw = files.get('_rels/.rels')
  if (!rootRelsRaw) {
    errors.push('缺少包级关联信息')
  } else {
    try {
      parseXml(rootRelsRaw.toString('utf8'), '_rels/.rels')
    } catch {
      errors.push('包级关联信息无法读取')
    }
  }

  for (const part of overrides.keys()) {
    if (!files.has(part)) errors.push('内容类型声明指向了不存在的内部文件：' + part)
  }
  for (const [name] of files) {
    if (name === '[Content_Types].xml') continue
    if (!contentTypeFor(name, defaults, overrides)) {
      errors.push('内部文件缺少内容类型声明：' + name)
      continue
    }
    if (name.endsWith('.xml') || name.endsWith('.rels')) {
      try {
        parseXml(files.get(name).toString('utf8'), name)
      } catch {
        errors.push('内部文件内容无法读取：' + name)
      }
    }
  }

  for (const [name, data] of files) {
    if (!name.endsWith('.rels')) continue
    const source = sourceOfRels(name)
    if (source === null) {
      warnings.push('无法识别的内部关联路径：' + name)
      continue
    }
    let root
    try {
      root = parseXml(data.toString('utf8'), name)
    } catch {
      continue
    }
    const seen = new Set()
    for (const rel of childrenNamed(root, 'Relationship')) {
      const id = attrOf(rel, 'Id') || ''
      const target = attrOf(rel, 'Target') || ''
      const mode = attrOf(rel, 'TargetMode')
      if (!id) errors.push(name + '：关联关系缺少编号')
      if (seen.has(id)) errors.push(name + '：关联关系编号重复 ' + id)
      seen.add(id)
      if (!target) {
        errors.push(name + '：关联关系 ' + id + ' 缺少目标')
        continue
      }
      if (mode === 'External') continue
      const resolved = resolveTarget(dirOf(source), target)
      if (!resolved) continue
      if (!files.has(resolved)) errors.push(name + '：关联关系指向的目标不存在 ' + resolved)
    }
  }

  if (format === 'xlsx') {
    const workbook = Array.from(overrides.keys()).find((part) => /spreadsheetml\.sheet\.main\+xml$/.test(overrides.get(part)))
    if (workbook) {
      const workbookRels = (dirOf(workbook) ? dirOf(workbook) + '/' : '') + '_rels/' + workbook.split('/').pop() + '.rels'
      if (!files.has(workbookRels)) errors.push('工作簿缺少内部关联信息')
      else if (!Array.from(files.keys()).some((part) => /spreadsheetml\.worksheet\+xml$/.test(overrides.get(part) || ''))) {
        errors.push('工作簿中没有任何工作表')
      }
    }
  }
  if (format === 'pptx') {
    const slides = Array.from(overrides.keys()).filter((part) => /presentationml\.slide\+xml$/.test(overrides.get(part) || ''))
    if (!slides.length) errors.push('演示文稿中没有任何幻灯片')
    const masters = Array.from(overrides.keys()).filter((part) => /presentationml\.slideMaster\+xml$/.test(overrides.get(part) || ''))
    if (!masters.length) errors.push('演示文稿缺少幻灯片版式母版')
  }
  if (format === 'docx') {
    const document = Array.from(overrides.keys()).find((part) => /wordprocessingml\.document\.main\+xml$/.test(overrides.get(part) || ''))
    if (document && !files.has(document)) errors.push('主文档内容缺失')
  }
  if (!format) warnings.push('无法识别为 Word、Excel 或 PowerPoint 文档')

  return {
    ok: errors.length === 0,
    format,
    errors,
    warnings,
    stats: {
      parts: files.size,
      xmlParts: Array.from(files.keys()).filter((part) => part.endsWith('.xml') || part.endsWith('.rels')).length,
      overrides: overrides.size,
      size: buffer.length,
    },
  }
}

module.exports = { validatePackage, resolveTarget, sourceOfRels }
