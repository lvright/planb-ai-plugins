'use strict'

/**
 * 图纸结构化识别：把图纸文字与元数据归纳成产品、零件、材料、图号与尺寸。
 *
 * 宿主把 extractFile 的 doc 与可选 OCR 结果交给 buildRecognition，返回值可直接拼进
 * 检索摘要。规则全部是启发式的，取舍是宁可漏报不要误报：每个字段都记住命中来源，
 * confidence 按证据强弱分三档；图号只认标签值或严格的分段编号，尺寸会过滤日期、
 * 标准号、比例与列表序号。
 */

const MAX_PARTS = 30
const MAX_DIMENSIONS = 30
const MAX_MATERIALS = 8
const MAX_SIBLINGS = 20
const MAX_LINES = 4000
const MAX_LABEL_HITS = 12

/** sources 按固定顺序输出，避免同一字段在不同输入下顺序漂移。 */
const SOURCE_ORDER = [
  'titleFields', 'text-label', 'text-title', 'text-code', 'text-table', 'text-regex',
  'filename', 'dirname', 'blockRefs', 'blocks', 'meta.parts', 'meta.geometry', 'meta.size',
  'ocr', 'siblingNames',
]

const PLACEHOLDER_RE = /^(?:[-—–_/\\?？.。]+|无|暂无|待定|待补充|待确认|n\/?a|tbd|tba|null|none)$/i

/** 标题栏/表头字段名，用来挡住把“字段名”当成值的情况。 */
const FIELD_WORD_RE = /名称|编号|序号|数量|用量|材料|材质|规格|型号|图号|料号|备注|单位|重量|比例|页次|日期|版本|设计|审核|批准|qty|quantity|material|spec|name|number|code|weight|date|revision|remark/i

/** 图框、标注、符号类图块或文字，不属于零件。 */
const NON_PART_NAME_RE = /^\*|图框|标题|图签|图例|图幅|frame|title|border|尺寸|标注|dimension|center|中心线|剖面|hatch|填充|粗糙|roughness|气泡|bubble|balloon|符号|symbol|箭头|arrow|基准|datum|引线|leader|表格|table|明细栏|技术要求|工艺卡|工序|process|签名|签章|logo|公司|company|viewport|视口|布局|layout|defpoints|paper|annotation|注释/i

const PRODUCT_LABELS = [
  '产品名称', '产品型号', '产品代号', '项目名称', '项目代号', '总成名称', '部件名称',
  '设备名称', '设备型号', '整机型号', '机型', '产品名', 'product name', 'product model',
  'assembly name',
]

const PRODUCT_TITLE_KEYS = [
  'productName', 'productModel', 'product', 'model', 'projectName', 'project',
  'assemblyName', 'assembly', 'deviceName', 'equipmentName', 'machineModel',
]

const PART_LABELS = [
  '零件名称', '零件名', '组件名称', '子件名称', '物料名称', '零件品名', '品名',
  'part name', 'component name', 'item name',
]

const PART_SECTION_RE = /^(?:零件清单|零件明细表|零件明细|零件表|零件列表|物料清单|物料明细表|物料明细|物料表|物料列表|BOM表|BOM|组件清单|组件明细|子件清单|子件明细|装配清单|装配明细|明细表)\s*[：:]?\s*(.*)$/i

const MATERIAL_LABELS = [
  '材料/规范', '材料规范', '材料牌号', '材质/材料', '材质说明', '材料说明', '所用材料',
  '主体材料', '毛坯材料', '材质', '材料', 'material/spec', 'material', 'spec',
]

const DRAWING_LABELS = [
  '图号/料号', '图样代号', '图样编号', '零件编码', '产品图号', '图纸编号', '图纸代号',
  '零件号', '物料编码', '物料号', '图号', '料号', 'part number', 'part no.', 'part no',
  'partno', 'part code', 'dwg no.', 'dwg no', 'drawing no.', 'drawing no', 'drawing number',
]

const SIZE_LABELS = [
  '外形轮廓尺寸', '外形尺寸', '外包尺寸', '产品尺寸', '零件尺寸', '总体尺寸',
  '长×宽×高', '长x宽x高', 'overall size', 'dimensions', 'dimension', 'size',
]

/** 文件名里不算产品名的通用词；整名都是这些词时判定为无产品信息。 */
const GENERIC_STEM_TOKENS = new Set([
  'readme', 'index', 'main', 'untitled', 'new', 'file', 'demo', 'test', 'sample', 'example',
  'tmp', 'temp', 'draft', 'drawing', 'drawings', 'sheet', 'sheets', 'view', 'section', 'detail',
  'model', 'data', 'output', 'out', 'result', 'results', 'screenshot', 'image', 'img', 'photo',
  'scan', 'attachment', 'part', 'parts', 'assembly', 'assy', 'bom', 'top', 'bottom', 'front', 'back', 'thumbnail', 'picture', 'pic', 'screenshot', 'logo', 'icon', 'background', 'slide', 'cover',
  'side', 'layout', '说明', '说明书', '文档', '报告', '清单', '明细', '明细表', '测试', '示例',
  '演示', '草稿', '未命名', '无标题', '新建', '文件', '图纸', '图', '附件', '模型', '图片', '截图',
  '扫描', '计算', '输出', '零件图', '装配图', '主视图', '俯视图', '侧视图', '剖视图', '总装图',
])

/** 文件名尾部的“文档类型”词，拼产品名时剥掉。 */
const GENERIC_DOC_SUFFIXES = new Set([
  '图纸', '图', 'drawing', 'drawings', 'dwg', 'sheet', 'view', 'section', 'detail', '工艺卡',
  '工序卡', '装配图', '示意图', '剖面图', '零件图', '总装图', '布置图', '概念布置图',
  '设计说明', '说明书', '报告', '清单', '明细表', 'bom', 'preview', '预览', '附件', '图片',
])

/** 材料牌号/类别；顺序参与“按出现位置排序”。 */
const MATERIAL_PATTERN_SOURCES = [
  '\\b(?:SECC|SGCC|SPCC|SPHC|SUH\\d{1,4})\\b',
  '\\bSUS\\d{2,4}[A-Z]?\\b',
  '\\bDC\\d{2,4}\\b',
  '\\bAL\\d{4}\\b',
  '\\b(?:6061|6063|6082|7075|5052|5085|2024)(?:-T\\d+)?\\b',
  '\\bQ(?:195|215|235|255|275|295|345|355|390|420|460)[A-Z]?\\b',
  '(?<![A-Za-z0-9])45#',
  '\\bC(?:3604|2680|2700|5191|3771)\\b',
  '\\b(?:H62|H65|H68)\\b',
  '\\b(?:POM|ABS|PC|PA6|PA66|PA12|PA46|PBT|PMMA|PET|PVC|TPU|TPE|PEEK|PC/ABS|PC-ABS|PCABS)\\b',
  '尼龙|不锈钢|铝合金|冷轧板|镀锌板|热轧板|碳钢|工具钢|弹簧钢|黄铜|紫铜|青铜|钛合金|镁合金|铸铁|球墨铸铁',
]

const PRODUCT_NAME_TAIL_RE = /(?:装配图|总装图|示意图|概念布置图|布置图|零件图|工程图|图纸)$/
const PRODUCT_KEYWORD_RE = /总成|装配体|组件|整机|设备|产品|机型|部件/
const TECH_SENTENCE_RE = /技术要求|未注|公差|材料|材质|尺寸|日期|比例|版本|说明|注意|要求/

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asText(value) {
  return typeof value === 'string' ? value : ''
}

function firstText(value) {
  if (typeof value === 'string') return value.trim()
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = asText(item).trim()
      if (text) return text
    }
  }
  return ''
}

function compact(value) {
  return asText(value).normalize('NFKC').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function normalizeKey(value) {
  return compact(value).toLowerCase().replace(/[\s_-]+/g, '')
}

function splitTextLines(value) {
  return asText(value)
    .normalize('NFKC')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[\t\u00a0]+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[]\\]/g, '\\$&')
}

function formatNumber(value) {
  const number = typeof value === 'number' ? value : Number(compact(value))
  if (!Number.isFinite(number)) return ''
  const rounded = Math.round(number * 1000) / 1000
  return String(rounded)
}

function stripLinePrefix(line) {
  return compact(line)
    .replace(/^(?:\(?\d{1,3}\)?[.)、．]|[-—–•·*]+|\d{1,3}\s+)\s*/, '')
    .trim()
}

function normalizeDiameter(raw) {
  const text = compact(raw).replace(/[φøØ∅]/g, 'Φ')
  const tolerance = /±\s*[\d.]+/.exec(text)
  const digits = /\d+(?:\.\d+)?/.exec(text)
  if (!digits) return ''
  return 'Φ' + digits[0] + (tolerance ? '±' + tolerance[0].replace(/[^\d.]/g, '') : '')
}

function normalizeRadius(raw) {
  const digits = /\d+(?:\.\d+)?/.exec(compact(raw))
  return digits ? 'R' + digits[0] : ''
}

function normalizePair(raw) {
  const parts = compact(raw).split(/\s*[×xX*]\s*/).filter(Boolean)
  if (parts.length !== 2) return ''
  const left = formatNumber(parts[0])
  const right = formatNumber(parts[1])
  if (!left || !right) return ''
  return left + ' × ' + right
}

function cleanDimensionValue(value) {
  let text = compact(value)
  if (!text || !/[\d]/.test(text)) return ''
  text = text.replace(/[，,；;。]+$/g, '').trim()
  text = text.replace(/[φøØ∅]/g, 'Φ')
  if (!text || text.length > 24) return ''
  return text
}

function isPartName(value) {
  const name = compact(value)
  if (!name || name.length > 24) return false
  if (PLACEHOLDER_RE.test(name)) return false
  if (/[：:；;。，,、|]/.test(name) || name.includes('.')) return false
  if (!/[\u3400-\u9fff]/.test(name) && !/[A-Za-z]{2,}/.test(name)) return false
  if (!/[A-Za-z\u3400-\u9fff]/.test(name)) return false
  if (FIELD_WORD_RE.test(name)) return false
  if (NON_PART_NAME_RE.test(name)) return false
  return true
}

function isProductName(value) {
  const name = compact(value)
  if (!name || name.length < 2 || name.length > 40) return false
  if (PLACEHOLDER_RE.test(name)) return false
  if (/[：:；;。]/.test(name)) return false
  if (!/[\u3400-\u9fff]/.test(name) && !/[A-Za-z]{2,}/.test(name)) return false
  if (FIELD_WORD_RE.test(name) && name.length <= 4) return false
  return true
}

function isMaterialValue(value) {
  const name = compact(value)
  if (!name || name.length > 24) return false
  if (PLACEHOLDER_RE.test(name)) return false
  if (/^[\d\s.\-+/]+$/.test(name)) return false
  if (/^(?:材料|材质|material|spec|规格)$/i.test(name)) return false
  if (/[：:；;。]/.test(name)) return false
  return true
}

function isDrawingNo(value) {
  const text = compact(value)
  if (!text || text.length < 2 || text.length > 40) return false
  if (PLACEHOLDER_RE.test(text)) return false
  if (!/[A-Za-z]/.test(text) || !/\d/.test(text)) return false
  if (/[：:；;。，,]/.test(text)) return false
  return true
}

function isSizeValue(value) {
  const text = compact(value)
  if (!text || text.length < 3 || text.length > 40) return false
  if (!/\d/.test(text)) return false
  if (!/[×xX*]/.test(text)) return false
  return true
}

function canonicalMaterial(value) {
  const text = compact(value)
  if (!text) return ''
  if (/[\u3400-\u9fff]/.test(text)) return text
  if (/^[A-Za-z0-9#./-]+$/.test(text)) return text.toUpperCase()
  return text
}

function createSourceBag() {
  const sources = new Set()
  return {
    add(names) {
      for (const name of names || []) {
        const text = asText(name)
        if (text) sources.add(text)
      }
    },
    list() {
      const rank = (name) => {
        const index = SOURCE_ORDER.indexOf(name)
        return index >= 0 ? index : SOURCE_ORDER.length
      }
      return Array.from(sources).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    },
  }
}

function createCollector(limit) {
  const items = []
  const seen = new Set()
  return {
    add(value, sources) {
      const display = compact(value)
      if (!display) return false
      const key = normalizeKey(display)
      if (!key || seen.has(key)) return false
      seen.add(key)
      if (items.length >= limit * 4) return false
      items.push({ value: display, sources: Array.isArray(sources) ? sources : [sources].filter(Boolean) })
      return true
    },
    list() {
      return items
    },
  }
}

// ---------------------------------------------------------------------------
// 标签值与表格
// ---------------------------------------------------------------------------

function nextValueLine(lines, start) {
  for (let index = start; index < lines.length && index < start + 3; index += 1) {
    const line = stripLinePrefix(lines[index])
    if (!line) continue
    return { value: line, index }
  }
  return null
}

function cutLabelValue(value, labels, kind) {
  let text = compact(value)
  if (!text) return ''
  for (const label of labels) {
    const pattern = new RegExp('\\s+' + escapeRegExp(label) + '\\s*[：:]')
    const match = pattern.exec(text)
    if (match && match.index > 0) text = text.slice(0, match.index).trim()
  }
  text = text.split(/[；;]/)[0].trim()
  text = text.replace(/^[\s：:，,、。]+/, '').replace(/[\s：:，,、。]+$/, '').trim()
  if (kind === 'product') {
    const head = text.split(/\s*[—–]\s*|\s+一\s+/)[0].trim()
    if (head.length >= 2) text = head
  }
  return text
}

function findLabelValues(lines, labels, kind, options = {}) {
  const hits = []
  const sorted = [...labels].sort((a, b) => b.length - a.length)
  for (let index = 0; index < lines.length && hits.length < MAX_LABEL_HITS; index += 1) {
    const source = stripLinePrefix(lines[index])
    if (!source || source.length > 200) continue
    for (const label of sorted) {
      if (!source.startsWith(label)) continue
      const restRaw = source.slice(label.length)
      let raw = ''
      let nextLine = null
      if (/^[\s]*[：:]/.test(restRaw)) raw = restRaw.replace(/^[\s]*[：:]\s*/, '')
      else if (/^\s+/.test(restRaw)) raw = restRaw.trim()
      else if (kind === 'drawingNo' && /^[A-Za-z0-9]/.test(restRaw)) raw = restRaw.trim()
      else if (!restRaw.trim()) raw = ''
      else continue
      if (!raw.trim()) {
        if (!options.nextLine) continue
        nextLine = nextValueLine(lines, index + 1)
        if (!nextLine) continue
        raw = nextLine.value
      }
      const value = cutLabelValue(raw, labels, kind)
      let accepted = false
      if (kind === 'product') accepted = isProductName(value)
      else if (kind === 'part') accepted = isPartName(value)
      else if (kind === 'material') accepted = isMaterialValue(value)
      else if (kind === 'drawingNo') accepted = isDrawingNo(value)
      else if (kind === 'size') accepted = isSizeValue(value)
      if (!accepted) continue
      hits.push({ value, index: nextLine ? nextLine.index : index })
      break
    }
  }
  return hits
}

function labelHits(sourceGroups, labels, kind, options = {}) {
  const hits = []
  for (const group of sourceGroups) {
    if (!group.lines.length) continue
    const found = findLabelValues(group.lines, labels, kind, { nextLine: options.nextLine !== false })
    for (const hit of found) {
      hits.push({
        value: hit.value,
        sources: group.isOcr ? ['text-label', 'ocr'] : ['text-label'],
      })
      if (hits.length >= MAX_LABEL_HITS) return hits
    }
  }
  return hits
}

const HEADER_TOKEN_RE = /^(?:序号|编号|名称|数量|用量|材料|材质|规格|型号|单重|总重|备注|图号|料号|qty|quantity|material|spec|name|no|item|remark)$/i

function parseQuantityToken(token) {
  const value = compact(token)
  if (!value) return null
  let match = /^[×xX*]\s*(\d{1,4})$/.exec(value)
  if (match) return { value: Number(match[1]), strong: true }
  match = /^(\d{1,4})\s*(?:件|个|只|套|pcs?|sets?|片|条|根|组|块|支|枚|台|米|m)$/i.exec(value)
  if (match) return { value: Number(match[1]), strong: true }
  match = /^(\d{1,4})[×xX]$/.exec(value)
  if (match) return { value: Number(match[1]), strong: true }
  match = /^(\d{1,4})$/.exec(value)
  if (match) return { value: Number(match[1]), strong: false }
  return null
}

function materialTokensIn(value) {
  const text = asText(value)
  if (!text) return []
  const hits = []
  for (const source of MATERIAL_PATTERN_SOURCES) {
    const pattern = new RegExp(source, 'gi')
    let match
    while ((match = pattern.exec(text))) hits.push({ index: match.index, text: canonicalMaterial(match[0]) })
  }
  hits.sort((a, b) => a.index - b.index)
  return hits.map((item) => item.text).filter(Boolean)
}

function parseTableRow(line, strict) {
  let value = stripLinePrefix(line)
  if (!value || value.length > 160 || value.includes('：') || value.includes(':')) return ''
  let tokens
  if (/[|｜\t]/.test(value)) tokens = value.split(/[|｜\t]+/).map((item) => item.trim()).filter(Boolean)
  else tokens = value.split(/\s+/).filter(Boolean)
  if (tokens.length < 2) return ''
  // 行首序号：1 / 01 / 001 / 1001（表格里四位数也常是行号）
  while (tokens.length >= 3 && /^\d{1,4}[.)、]?$/.test(tokens[0])) tokens.shift()
  if (tokens.length < 2) return ''
  if (tokens.some((token) => HEADER_TOKEN_RE.test(token))) return ''
  let material = ''
  let quantity = null
  const rest = []
  for (const token of tokens) {
    if (!material) {
      const tokensInToken = materialTokensIn(token)
      if (tokensInToken.length && normalizeKey(tokensInToken[0]) === normalizeKey(token)) {
        material = tokensInToken[0]
        continue
      }
    }
    const amount = parseQuantityToken(token)
    if (amount && quantity === null) {
      quantity = amount
      continue
    }
    rest.push(token)
  }
  const name = rest.join(' ').trim()
  if (!isPartName(name)) return ''
  if (strict) {
    const accepted = Boolean(quantity && quantity.strong) || Boolean(material && quantity)
    if (!accepted) return ''
  } else if (!quantity && !material) {
    return ''
  }
  return name
}

function extractTableParts(sourceGroups) {
  const rows = []
  const seen = new Set()
  const add = (value) => {
    const name = compact(value)
    if (!isPartName(name)) return
    const key = normalizeKey(name)
    if (!key || seen.has(key)) return
    seen.add(key)
    rows.push({ value: name, sources: ['text-table'] })
  }
  for (const group of sourceGroups) {
    const lines = group.lines
    for (let index = 0; index < lines.length; index += 1) {
      const heading = PART_SECTION_RE.exec(stripLinePrefix(lines[index]))
      if (!heading) continue
      const inline = compact(heading[1] || '')
      if (inline) {
        for (const item of inline.split(/[、,，;；/]|\s{2,}/)) {
          const name = cutLabelValue(item, PART_LABELS, 'part')
          if (isPartName(name)) add(name)
        }
        continue
      }
      let miss = 0
      for (let cursor = index + 1; cursor < lines.length && cursor <= index + 80; cursor += 1) {
        const line = lines[cursor]
        if (!line) continue
        if (/^(?:技术要求|说明|备注|注[：:]|图号|日期|比例|审核|批准|材料)/.test(stripLinePrefix(line))) break
        const name = parseTableRow(line, false)
        if (name) {
          add(name)
          miss = 0
          continue
        }
        miss += 1
        if (miss >= 3) break
      }
    }
    for (const line of lines) {
      const name = parseTableRow(line, true)
      if (name) add(name)
    }
  }
  return rows
}

// ---------------------------------------------------------------------------
// 文件名
// ---------------------------------------------------------------------------

function stripExtension(name) {
  const value = compact(name)
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(value)
  if (!match) return value
  const base = value.slice(0, value.length - match[0].length)
  return base || value
}

function stripTrailingDocToken(stem) {
  const tokens = stem.match(/[^\s_-]+/g) || []
  if (tokens.length < 2) return stem
  const last = tokens[tokens.length - 1]
  if (!GENERIC_DOC_SUFFIXES.has(last.toLowerCase())) return stem
  const index = stem.toLowerCase().lastIndexOf(last.toLowerCase())
  if (index <= 0) return stem
  return stem.slice(0, index).replace(/[\s_-]+$/, '').trim()
}

function stripTrailingVersion(stem) {
  let value = stem
  value = value.replace(/[\s._-]*[vV]\d{1,3}$/, '')
  value = value.replace(/[\s._-]*(?:19|20)\d{2}[.\-_]\d{1,2}(?:[.\-_]\d{1,2})?$/, '')
  value = value.replace(/[\s._-]*(?:19|20)\d{2}$/, '')
  value = value.replace(/(?<=[\u3400-\u9fff])(?:19|20)\d{2}$/, '')
  value = value.replace(/[\s._-]*\(\d{1,2}\)$/, '')
  return value.trim()
}

function normalizeStem(stem) {
  let value = stem
  for (let round = 0; round < 4; round += 1) {
    const before = value
    value = stripTrailingDocToken(value)
    value = stripTrailingVersion(value)
    if (value === before) break
  }
  return value.trim()
}

function looksLikeCode(value) {
  const text = compact(value)
  if (!text) return true
  if (/[\u3400-\u9fff]/.test(text)) return false
  if (/[a-z]/.test(text)) return false
  return /[A-Z]/.test(text) && /\d/.test(text)
}

function isDescriptiveSegment(value) {
  const text = compact(value)
  if (!text) return false
  if (/[\u3400-\u9fff]/.test(text)) return true
  return /[a-z]{2,}/.test(text) || /[A-Za-z]{3,}/.test(text)
}

function isGenericStem(stem) {
  const tokens = compact(stem).split(/[\s_-]+/).filter(Boolean)
  if (!tokens.length) return true
  return tokens.every((token) => GENERIC_STEM_TOKENS.has(token.toLowerCase()))
}

function humanizeStem(stem) {
  const value = compact(stem)
  if (!value) return ''
  const segments = value.split(/[_\s]+/).filter(Boolean)
  // 编号前缀 + 描述名：301-R003B030001-00_马达齿 取“马达齿”
  if (segments.length >= 2) {
    const last = segments[segments.length - 1]
    const prefix = segments.slice(0, -1).join(' ')
    if (looksLikeCode(prefix) && isDescriptiveSegment(last)) return last
  }
  if (looksLikeCode(value)) return ''
  const tokens = value.replace(/[_-]+/g, ' ').replace(/\./g, ' ').replace(/\s+/g, ' ').trim().split(' ')
  while (tokens.length > 1 && GENERIC_DOC_SUFFIXES.has(tokens[tokens.length - 1].toLowerCase())) tokens.pop()
  return tokens.join(' ').trim()
}

function productFromFileName(name) {
  const stem = normalizeStem(stripExtension(name))
  if (!stem || isGenericStem(stem)) return ''
  const value = humanizeStem(stem)
  if (!value || isGenericStem(value)) return ''
  if (!/[\u3400-\u9fff]/.test(value) && !/[a-z]{2,}/.test(value)) return ''
  return isProductName(value) ? value : ''
}

const GENERIC_DIRS = new Set([
  'cad', 'drawing', 'drawings', 'model', 'models', 'docs', 'doc', 'data', 'files', 'file',
  'tmp', 'temp', 'workspace', 'desktop', 'downloads', 'home', 'users', 'out', 'output',
  'build', 'dist', 'export', 'exports', 'attachments', 'images', 'parts', 'new', 'untitled', 'media', 'ppt', 'assets', 'static', 'screenshots', 'outputs',
])

function productFromDir(dir) {
  const base = compact(dir).replace(/[\\/]+$/, '').split(/[\\/]/).pop() || ''
  if (!base || GENERIC_DIRS.has(base.toLowerCase())) return ''
  const stem = normalizeStem(stripExtension(base))
  if (!stem || isGenericStem(stem)) return ''
  const value = humanizeStem(stem)
  if (!value || isGenericStem(value)) return ''
  if (!/[\u3400-\u9fff]/.test(value) && !/[a-z]{2,}/.test(value)) return ''
  return isProductName(value) ? value : ''
}

/** 图片没有结构化标题栏，OCR 文本里同时出现图号/材料等标识与工程制图标记才当作制造图纸 */
function hasImageDrawingEvidence(context) {
  if (context.hasTitleFields) return true
  const text = context.sourceGroups.map((group) => group.lines.join('\n')).join('\n')
  if (!text.trim()) return false
  const identity = /图号|图名|零件名称|产品名称|产品名|品名|材料\s*[:：]|材质\s*[:：]|名称\s*[:：]/
  const drafting = /未注公差|技术要求|表面粗糙度|表面处理|热处理|图幅|比例\s*[:：]?\s*\d+\s*[:：]\s*\d+|Ra\s*\d|±|Φ|φ|Ø|⌀|GB\/T|HRC|硬度|倒角|圆角|孔径|螺纹|SUS\s?\d{3}|AL\s?\d{4}|Q235|SECC|SPCC|DC0\d|45#/i
  return identity.test(text) && drafting.test(text)
}

// ---------------------------------------------------------------------------
// 各字段识别
// ---------------------------------------------------------------------------

function extractProduct(context) {
  const hits = labelHits(context.sourceGroups, PRODUCT_LABELS, 'product')
  for (const hit of hits) {
    if (isProductName(hit.value)) return { value: hit.value, sources: hit.sources }
  }
  for (const key of PRODUCT_TITLE_KEYS) {
    const value = compact(context.titleFields[key])
    if (isProductName(value)) return { value, sources: ['titleFields'] }
  }
  const partName = compact(context.titleFields.partName)
  if (isProductName(partName)) return { value: partName, sources: ['titleFields'] }
  const title = extractTitleProduct(context)
  if (title) return title
  // 普通照片、截图与文档不能只因为文件名像零件名就被当成产品；图纸/PDF 仍保留文件名线索
  const allowFileHint = compact(context.doc.kind) === 'drawing' || compact(context.doc.ext).toLowerCase() === 'pdf'
  if (allowFileHint) {
    const fromFile = productFromFileName(context.fileName)
    if (fromFile) return { value: fromFile, sources: ['filename'] }
    const fromDir = productFromDir(context.doc.dir || '')
    if (fromDir) return { value: fromDir, sources: ['dirname'] }
  }
  return null
}

function extractTitleProduct(context) {
  for (const group of context.sourceGroups) {
    for (const rawLine of group.lines) {
      const line = stripLinePrefix(rawLine)
      if (!line || line.length < 4 || line.length > 40) continue
      if (/[：:]/.test(line)) continue
      if (!/图/.test(line) && !/\s[—–一]\s/.test(line)) continue
      const head = line.split(/\s*[—–]\s*|\s+一\s+/)[0].trim()
      const candidate = head.replace(PRODUCT_NAME_TAIL_RE, '').trim()
      if (candidate === line || candidate.length < 3 || candidate.length > 24) continue
      if (!PRODUCT_KEYWORD_RE.test(candidate)) continue
      if (TECH_SENTENCE_RE.test(candidate)) continue
      if (!isProductName(candidate)) continue
      return { value: candidate, sources: group.isOcr ? ['text-title', 'ocr'] : ['text-title'] }
    }
  }
  return null
}

function extractParts(context, product) {
  const collector = createCollector(MAX_PARTS)
  for (const hit of labelHits(context.sourceGroups, PART_LABELS, 'part')) collector.add(hit.value, hit.sources)
  const partName = compact(context.titleFields.partName)
  if (partName) collector.add(partName, ['titleFields'])
  for (const row of extractTableParts(context.sourceGroups)) collector.add(row.value, row.sources)
  for (const block of blockPartNames(context.meta)) collector.add(block.name, [block.source])
  for (const part of metaParts(context.meta)) collector.add(part, ['meta.parts'])
  const productKey = product ? normalizeKey(product.value) : ''
  const drawingKey = context.drawingNo ? normalizeKey(context.drawingNo) : ''
  for (const sibling of siblingParts(context, productKey, drawingKey)) collector.add(sibling, ['siblingNames'])
  return collector.list().slice(0, MAX_PARTS).map((item) => item.value)
}

function blockPartNames(meta) {
  const out = []
  const push = (raw, source) => {
    const text = compact(raw)
    if (!text) return
    if (/^\*/.test(text)) return
    const name = text.replace(/\s*[×xX*]\s*\d+$/, '').trim()
    if (!isPartName(name)) return
    out.push({ name, source })
  }
  if (Array.isArray(meta.blockRefs)) {
    for (const item of meta.blockRefs.slice(0, 60)) {
      if (typeof item === 'string') push(item, 'blockRefs')
      else if (isPlainObject(item)) push(item.name || item.block || item.ref || '', 'blockRefs')
    }
  }
  if (Array.isArray(meta.blocks)) {
    for (const item of meta.blocks.slice(0, 80)) {
      if (typeof item === 'string') push(item, 'blocks')
      else if (isPlainObject(item)) push(item.name || '', 'blocks')
    }
  }
  return out
}

function metaParts(meta) {
  if (!Array.isArray(meta.parts)) return []
  const out = []
  for (const item of meta.parts.slice(0, 200)) {
    const name = compact(item)
    if (isPartName(name)) out.push(name)
  }
  return out
}

function siblingParts(context, productKey, drawingKey) {
  const names = Array.isArray(context.options.siblingNames) ? context.options.siblingNames : []
  const out = []
  const seen = new Set()
  for (const item of names.slice(0, 200)) {
    const raw = compact(item)
    if (!raw) continue
    const stem = normalizeStem(stripExtension(raw))
    if (!stem || isGenericStem(stem)) continue
    if (normalizeKey(stem) === normalizeKey(context.fileStem)) continue
    const value = humanizeStem(stem)
    if (!value || isGenericStem(value)) continue
    if (!isPartName(value)) continue
    const key = normalizeKey(value)
    if (!key || seen.has(key)) continue
    if (key === productKey || key === drawingKey) continue
    seen.add(key)
    out.push(value)
    if (out.length >= MAX_SIBLINGS) break
  }
  return out
}

function extractMaterials(context) {
  const collector = createCollector(MAX_MATERIALS)
  const addFromField = (raw, sources) => {
    const value = compact(raw)
    if (!value) return
    const tokens = materialTokensIn(value)
    if (tokens.length) {
      for (const token of tokens) collector.add(canonicalMaterial(token), sources)
      return
    }
    if (isMaterialValue(value)) collector.add(canonicalMaterial(value), sources)
  }
  for (const key of ['material', 'materialSpec', 'materialGrade']) {
    const value = compact(context.titleFields[key])
    if (value) addFromField(value, ['titleFields'])
  }
  for (const hit of labelHits(context.sourceGroups, MATERIAL_LABELS, 'material')) addFromField(hit.value, hit.sources)
  for (const group of context.sourceGroups) {
    for (const line of group.lines) {
      for (const token of materialTokensIn(line)) {
        collector.add(token, group.isOcr ? ['text-regex', 'ocr'] : ['text-regex'])
      }
    }
  }
  return collector.list().slice(0, MAX_MATERIALS).map((item) => item.value)
}

function extractDrawingNo(context) {
  for (const value of [context.titleFields.partNo, context.titleFields.drawingNo, context.titleFields.partNumber]) {
    const text = compact(value)
    if (isDrawingNo(text)) return { value: text, sources: ['titleFields'] }
  }
  for (const hit of labelHits(context.sourceGroups, DRAWING_LABELS, 'drawingNo')) {
    if (isDrawingNo(hit.value)) return { value: hit.value, sources: hit.sources }
  }
  for (const group of context.sourceGroups) {
    const code = findDrawingCode(group.lines)
    if (code) return { value: code, sources: group.isOcr ? ['text-code', 'ocr'] : ['text-code'] }
  }
  const allowFileHint = compact(context.doc.kind) === 'drawing' || compact(context.doc.ext).toLowerCase() === 'pdf'
  if (allowFileHint) {
    const fromFile = findDrawingCode([stripExtension(context.fileName)])
    if (fromFile) return { value: fromFile, sources: ['filename'] }
  }
  return null
}

/** 图号候选：至少两级分隔的字母数字段，避开普通规格型号（如 ST-12）与标准号。 */
function findDrawingCode(lines) {
  for (const rawLine of lines) {
    const line = stripLinePrefix(rawLine).replace(/^[\s,，、]+/, '')
    if (!line || line.length > 40) continue
    if (!/^[A-Za-z][A-Za-z0-9]*(?:[-_][A-Za-z0-9]{1,8}){2,}$/.test(line)) continue
    if (!/\d/.test(line)) continue
    // 必须有两位数以上的编号段，finger_joint_v6 这类普通文件名不算图号
    if (!/(?:^|[-_])\d{2,}(?:$|[-_])/.test(line)) continue
    if (/^(?:GB|ISO|DIN|JIS|ASTM|IEC|EN|QB|JB|HG|TB|GJB)[-_]/i.test(line)) continue
    return line
  }
  return ''
}

function extractSize(context) {
  const meta = context.meta
  const candidates = [
    ['meta.size', compact(meta.sizeMm)],
    ['meta.size', compact(isPlainObject(meta.geometry) ? meta.geometry.size : '')],
    ['meta.size', sizeFromBbox(meta)],
  ]
  for (const [source, value] of candidates) {
    if (isSizeValue(value)) return { value, sources: [source] }
  }
  for (const hit of labelHits(context.sourceGroups, SIZE_LABELS, 'size')) {
    const value = hit.value.replace(/\s*[×xX*]\s*/g, ' × ')
    if (isSizeValue(value)) return { value, sources: hit.sources }
  }
  return null
}

function sizeFromBbox(meta) {
  const bbox = meta.bbox
  if (!Array.isArray(bbox) || bbox.length < 2) return ''
  const values = bbox.slice(0, 3).map((item) => formatNumber(item)).filter(Boolean)
  if (values.length < 2) return ''
  return values.join(' × ') + (bbox.length >= 3 ? ' mm' : '')
}

function dimensionFromValue(item) {
  if (typeof item === 'number') {
    const formatted = formatNumber(item)
    return formatted ? { value: formatted, bare: true } : null
  }
  const text = compact(item)
  if (!text) return null
  if (/^-?\d+(?:\.\d+)?$/.test(text)) {
    const formatted = formatNumber(text)
    return formatted ? { value: formatted, bare: true } : null
  }
  const value = cleanDimensionValue(text)
  return value ? { value, bare: false } : null
}

function extractDimensions(context) {
  const meta = context.meta
  const geometry = isPlainObject(meta.geometry) ? meta.geometry : {}
  const entries = []
  const push = (entry, sources) => {
    if (!entry || !entry.value) return
    entries.push({ value: entry.value, sources, bare: Boolean(entry.bare) })
  }
  if (isPlainObject(geometry.dimensions) && Array.isArray(geometry.dimensions.values)) {
    for (const item of geometry.dimensions.values.slice(0, 200)) {
      push(dimensionFromValue(item), ['meta.geometry'])
    }
  }
  if (isPlainObject(geometry.holes) && Array.isArray(geometry.holes.groups)) {
    for (const item of geometry.holes.groups.slice(0, 24)) {
      const value = cleanDimensionValue(item)
      if (value) push({ value, bare: false }, ['meta.geometry'])
    }
  }
  for (const value of circleDiameterEntries(meta)) push({ value, bare: false }, ['meta.geometry'])
  const size = context.size
  for (const group of context.sourceGroups) {
    for (const line of group.lines) {
      for (const value of structuredTextDimensions(line)) {
        push({ value, bare: false }, group.isOcr ? ['text-regex', 'ocr'] : ['text-regex'])
      }
    }
  }
  for (const group of context.sourceGroups) {
    for (const line of group.lines) {
      for (const value of plainNumberDimensions(line)) {
        push({ value, bare: true }, group.isOcr ? ['text-regex', 'ocr'] : ['text-regex'])
      }
    }
  }
  const seen = new Set()
  const merged = []
  for (const entry of entries) {
    const key = normalizeKey(entry.value)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(entry)
  }
  // 纯数字里同时出现大量四位数以上，多半是坐标而不是尺寸
  const bareBig = merged.filter((entry) => entry.bare && !/[ΦR±×]/.test(entry.value) && Number(entry.value) > 1000)
  const dropBareBig = bareBig.length > 8
  const kept = merged.filter((entry) => !(dropBareBig && entry.bare && !/[ΦR±×]/.test(entry.value) && Number(entry.value) > 1000))
  const sizeEntry = size ? sizeDimensionEntry(size.value) : ''
  const withoutSize = kept.filter((entry) => entry.value !== sizeEntry)
  const trimmed = sizeEntry ? withoutSize.slice(0, MAX_DIMENSIONS - 1) : withoutSize.slice(0, MAX_DIMENSIONS)
  const result = trimmed.map((entry) => ({ value: entry.value, sources: entry.sources }))
  if (sizeEntry) result.push({ value: sizeEntry, sources: ['meta.size'] })
  return result
}

function sizeDimensionEntry(size) {
  let value = compact(size)
  if (!value) return ''
  value = value.replace(/[（(][^）)]*[）)]\s*$/, '').trim()
  value = value.replace(/\s*[×xX*]\s*/g, '×')
  const entry = '外包尺寸：' + value
  return entry.length <= 24 ? entry : ''
}

function circleDiameterEntries(meta) {
  if (!Array.isArray(meta.circleDiameters)) return []
  const out = []
  for (const item of meta.circleDiameters.slice(0, 24)) {
    let diameter = ''
    let count = ''
    if (Array.isArray(item)) {
      diameter = formatNumber(item[0])
      count = formatNumber(item[1])
    } else if (isPlainObject(item)) {
      diameter = formatNumber(item.diameter ?? item.value ?? item.d ?? '')
      count = formatNumber(item.count ?? '')
    } else if (typeof item === 'string') {
      const match = /([ΦφØø∅]?\s*\d+(?:\.\d+)?)(?:\s*[×xX]\s*(\d+))?/.exec(item)
      if (match) {
        diameter = formatNumber(match[1])
        count = match[2] || ''
      }
    }
    if (!diameter) continue
    out.push(count ? 'Φ' + diameter + ' × ' + count : 'Φ' + diameter)
  }
  return out
}

function structuredTextDimensions(line) {
  const out = []
  const text = asText(line)
  if (!text || text.length > 400) return out
  for (const match of text.matchAll(/[ΦφØø∅]\s*\d+(?:\.\d+)?(?:\s*±\s*\d+(?:\.\d+)?)?/g)) {
    const value = normalizeDiameter(match[0])
    if (value) out.push(value)
  }
  for (const match of text.matchAll(/\bR\s?\d+(?:\.\d+)?\b/g)) {
    const value = normalizeRadius(match[0])
    if (value) out.push(value)
  }
  for (const match of text.matchAll(/\d+(?:\.\d+)?\s*[×xX*]\s*\d+(?:\.\d+)?/g)) {
    const value = normalizePair(match[0])
    if (value) out.push(value)
  }
  for (const match of text.matchAll(/\d+(?:\.\d+)?\s*[±]\s*\d+(?:\.\d+)?/g)) {
    const value = match[0].replace(/\s+/g, '')
    if (value && value.length <= 24) out.push(value)
  }
  for (const match of text.matchAll(/\d+(?:\.\d+)?\s*[+\-]\s*0?\.\d+/g)) {
    const value = compact(match[0])
    if (value && value.length <= 24) out.push(value)
  }
  return out
}

function plainNumberDimensions(line) {
  const out = []
  let text = asText(line)
  if (!text || text.length > 400) return out
  text = text
    .replace(/[ΦφØø∅]\s*\d+(?:\.\d+)?(?:\s*±\s*\d+(?:\.\d+)?)?/g, ' ')
    .replace(/\bR\s?\d+(?:\.\d+)?\b/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*[×xX*]\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*[±]\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*[+\-]\s*0?\.\d+/g, ' ')
  const pattern = /(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g
  let match
  while ((match = pattern.exec(text))) {
    const raw = match[0]
    const index = match.index
    const before = text[index - 1] || ''
    const after = text[index + raw.length] || ''
    const head = text.slice(0, index)
    if (before === ':' || after === ':') continue
    if (before === '/' || after === '/') continue
    if (/[±+\-]/.test(before) || /[±+\-]/.test(after)) continue
    if (after === '°' || after === '%') continue
    if (after === '-' && /^[A-Za-z]/.test(text.slice(index + raw.length + 1))) continue
    if (before === '-' && /[A-Za-z0-9]$/.test(text[index - 2] || '')) continue
    if (/^[.)、．]/.test(after) && !head.trim()) continue
    if (/(?:GB\/?T?|ISO|DIN|JIS|ASTM|IEC|EN|QB|JB|HG|TB|GJB|ROHS|REACH)[\s:：-]*$/i.test(head)) continue
    const number = Number(raw)
    if (!Number.isFinite(number)) continue
    if (number === 0 || number === 1) continue
    if (Number.isInteger(number) && number >= 1900 && number <= 2100) continue
    if (number > 100000) continue
    out.push(formatNumber(number))
  }
  return out
}

// ---------------------------------------------------------------------------
// 组装
// ---------------------------------------------------------------------------

function collectContext(doc, options) {
  const safeDoc = isPlainObject(doc) ? doc : {}
  const safeOptions = isPlainObject(options) ? options : {}
  const meta = isPlainObject(safeDoc.meta) ? safeDoc.meta : {}
  const titleFields = isPlainObject(meta.titleFields) ? meta.titleFields : {}
  const fileName = compact(safeDoc.name) || (asText(safeDoc.path).split(/[\\/]/).pop() || '')
  const textLines = splitTextLines(safeDoc.text)
  const ocrLineItems = Array.isArray(safeOptions.ocrLines) ? safeOptions.ocrLines : null
  const ocrLines = ocrLineItems
    ? ocrLineItems
        .map((item) => (typeof item === 'string' ? item : isPlainObject(item) ? item.text : ''))
        .filter((item) => typeof item === 'string' && item.trim())
        .flatMap((item) => splitTextLines(item))
        .slice(0, MAX_LINES)
    : []
  let ocrText = asText(safeOptions.ocrText)
  if (!ocrText && ocrLines.length) ocrText = ocrLines.join('\n')
  const ocrTextLines = splitTextLines(ocrText)
  const sourceGroups = []
  if (textLines.length) sourceGroups.push({ lines: textLines, isOcr: false })
  if (ocrLines.length) sourceGroups.push({ lines: ocrLines, isOcr: true })
  else if (ocrTextLines.length) sourceGroups.push({ lines: ocrTextLines, isOcr: true })
  const ocrMeta = isPlainObject(meta.ocr) ? meta.ocr : {}
  const ocrChars = Number(ocrMeta.chars)
  const hasOcr = Boolean(
    asText(safeOptions.ocrText) ||
    ocrLines.length ||
    (Number.isFinite(ocrChars) && ocrChars > 0) ||
    (compact(safeDoc.kind) === 'image' && textLines.length > 0),
  )
  const hasTitleFields = Object.values(titleFields).some((value) => compact(firstText(value)) || Number.isFinite(Number(value)))
  return {
    doc: safeDoc,
    options: safeOptions,
    meta,
    titleFields,
    fileName,
    fileStem: normalizeStem(stripExtension(fileName)),
    sourceGroups,
    hasOcr,
    hasTitleFields,
  }
}

function emptyResult() {
  return {
    product: '',
    parts: [],
    materials: [],
    drawingNo: '',
    dimensions: [],
    size: '',
    confidence: 'low',
    sources: [],
  }
}

/** 图块/表格里混进来的工序、注释、匿名块不是零件；产品名自身也不能重复算零件。 */
const NON_PART_NAME = /^(?:客户代码|来料检验|品质检验|检验|工序|流程|零件|部件|客户|供应商|日期|版本|页码|页次|比例|材料|材质|数量|备注|名称|图号|料号|BOM|BRKLINE|BRK|None|null|N\/A|出货|包装|组装|来料|返工|返修|报废)$|^A\$C|^_[A-Za-z]|MODEL.?SPACE|PAPER.?SPACE|CENTER.?MARK|DATUM|气泡|齿轮参数|参数表|表面粗糙度|基准|符号|图框|标题栏|明细表|序号|技术要求|公差|标注|工序|流程|检验|来料|出货|包装|返工|返修|报废|CNC|车削|铣削|滚齿|磨削|热处理|阳极|氧化|电镀|喷涂|焊接|压铆|装配|盐雾|浸油|OQC|FQC|IQC|IPQC/i

function sanitizeParts(parts, product, drawingNo) {
  const seen = new Set()
  const out = []
  for (const raw of parts || []) {
    const value = compact(raw)
    if (!value || value.length > 30) continue
    if (NON_PART_NAME.test(value)) continue
    if (product && normalizeKey(value) === normalizeKey(product)) continue
    if (drawingNo && normalizeKey(value) === normalizeKey(drawingNo)) continue
    const key = normalizeKey(value)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(value)
    if (out.length >= MAX_PARTS) break
  }
  return out
}

/** 文字里的 Φ/R/配合尺寸会混入坐标、标准号、版本号；这里做保守清洗。 */
function sanitizeDimensions(dimensions) {
  const seen = new Set()
  const out = []
  for (const entry of dimensions || []) {
    const value = compact(entry && entry.value !== undefined ? entry.value : entry)
    if (!value || value.length > 28) continue
    if (seen.has(value)) continue
    if (/^R0(?:\.0+)?$/i.test(value)) continue
    const sources = (entry && entry.sources) || []
    const fromGeometry = sources.includes('meta.geometry')
    const tolerance = /±\s*(\d+(?:\.\d+)?)/.exec(value)
    if (tolerance && Number(tolerance[1]) > 10) continue
    const plain = /^[ΦφØ⌀]?\s*(\d+(?:\.\d+)?)$/.exec(value)
    if (plain) {
      const number = Number(plain[1])
      if (number > 2000) continue
      if (Number.isInteger(number) && number >= 1900 && number <= 2100) continue
      // 文本里裸整数多半是序号、页数或碎片；Φ/R 前缀和几何抽取的尺寸才保留
      if (!fromGeometry && Number.isInteger(number) && !/^[ΦφØ⌀R]/i.test(value)) continue
    }
    if (/[ΦφØ⌀]\s*\d{4,}/.test(value)) continue
    if (/^\d{4,}$/.test(value)) continue
    seen.add(value)
    out.push(value)
    if (out.length >= MAX_DIMENSIONS) break
  }
  return out
}

/** 文件名里的 main/view/part 这类视图后缀不是产品名。 */
function cleanProductName(value) {
  return compact(value).replace(/[\s_-]+(?:main|view|part|drawing|top|bottom|front|back|side|model|assembly|sheet|layout)$/i, '').trim()
}

/**
 * 从一份图纸文档里识别产品、零件、材料、图号、尺寸与外包尺寸。
 *
 * @param {object} doc 知识库宿主抽取结果：name / path / dir / ext / kind / text / meta
 * @param {object} [options] 可选：ocrText / ocrLines / siblingNames
 * @returns {{ product: string, parts: string[], materials: string[], drawingNo: string,
 *   dimensions: string[], size: string, confidence: 'high'|'medium'|'low', sources: string[] }}
 */
function buildRecognition(doc, options = {}) {
  if (!isPlainObject(doc)) return emptyResult()
  const context = collectContext(doc, options)
  if (compact(doc.kind) === 'image' && !hasImageDrawingEvidence(context)) {
    const empty = emptyResult()
    return empty
  }
  const sources = createSourceBag()
  if (context.hasTitleFields) sources.add(['titleFields'])

  let product = extractProduct(context)
  if (product) product = { value: cleanProductName(product.value), sources: product.sources }
  if (product && !product.value) product = null
  if (product) sources.add(product.sources)
  let drawing = extractDrawingNo(context)
  if (!drawing && context.meta && context.meta.title) {
    const title = compact(context.meta.title)
    const titleHit = /([A-Za-z][A-Za-z0-9]*(?:[-_][A-Za-z0-9]{1,8}){2,})/.exec(title)
    if (titleHit && /[A-Za-z]/.test(titleHit[1]) && /(?:^|[-_])\d{2,}(?:$|[-_])/.test(titleHit[1])) drawing = { value: titleHit[1], sources: ['pdf-title'] }
  }
  if (drawing) sources.add(drawing.sources)
  context.drawingNo = drawing ? drawing.value : ''
  const parts = sanitizeParts(extractParts(context, product), product ? product.value : '', drawing ? drawing.value : '')
  if (parts.length) {
    // 零件来源在 extractParts 内已按优先级去重，这里补记实际用到的来源
  }
  if (parts.length) {
    for (const name of parts) {
      if (name && context.titleFields.partName && normalizeKey(name) === normalizeKey(compact(context.titleFields.partName))) sources.add(['titleFields'])
    }
  }
  const materials = extractMaterials(context)
  if (materials.length) sources.add(['text-regex'])
  const size = extractSize(context)
  if (size) sources.add(size.sources)
  context.size = size
  const dimensions = extractDimensions(context)
  for (const entry of dimensions) sources.add(entry.sources)

  let confidence = 'low'
  const identityFromText = Boolean(product && product.sources.some((source) => source !== 'filename' && source !== 'dirname')) ||
    Boolean(drawing && drawing.sources.some((source) => source !== 'filename'))
  const structured = context.hasTitleFields || context.hasOcr || identityFromText
  if (structured && (product || drawing)) confidence = 'high'
  else if (product || drawing || dimensions.length) confidence = 'medium'

  return {
    product: product ? product.value : '',
    parts,
    materials,
    drawingNo: drawing ? drawing.value : '',
    dimensions: sanitizeDimensions(dimensions),
    size: size ? size.value : '',
    confidence,
    sources: sources.list(),
  }
}

module.exports = { buildRecognition }
