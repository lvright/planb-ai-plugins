/**
 * 知识图谱抽取
 *
 * 把 BOM、图纸、工艺文件里的产品、零件、材料、特征、工序抽成结构化记录，
 * 同时生成可被 BM25 检索的文本块。只做启发式识别：
 * 表格靠表头别名，图纸靠标题栏与实体统计，工艺靠工序表/箭头流程。
 */

const KG_VERSION = 2
const MAX_BOM_ROWS = 400
const MAX_STEPS = 120
const MAX_NODES = 1200
const MAX_EDGES = 3000
const MAX_FEATURE_TEXT = 600

const FIELD_ALIASES = {
  partNo: ['物料编码', '物料号', '料号', '零件号', '图号', '零件编码', '编码', 'part no', 'partno', 'pn', 'code'],
  name: ['名称', '物料名称', '零件名称', '品名', '件名', '零件', '描述', 'description', 'name'],
  spec: ['规格型号', '规格/材质', '规格', '型号', 'spec'],
  material: ['材料', '材质', 'material'],
  qty: ['数量', '用量', 'qty', 'quantity'],
  unit: ['单位', 'unit'],
  version: ['版本', '版次', 'rev', 'revision'],
  supply: ['供应类型', '供应', '来源', 'type'],
  supplier: ['供应商', '厂家', 'supplier', 'vendor'],
  process: ['工序', '工艺', '加工方式', '表面处理', 'process'],
  note: ['备注', '说明', 'note', 'remark'],
}

const PROCESS_ALIASES = {
  seq: ['工序号', '工步号', '工序', '序号', 'op', 'step'],
  name: ['工序名称', '工序内容', '工步名称', '工步内容', '名称', '内容', 'process'],
  equipment: ['设备', '机床', '设备名称', 'equipment', 'machine'],
  time: ['工时', '单件工时', '时间', 'time'],
  params: ['工艺参数', '参数', '要求', 'params'],
}

/** 箭头链/表格里的“像工序的一步”提示词，用来挡住文档里的接口路径、版本号等噪声。 */
const PROCESS_STEP_HINT = /下料|切割|冲压|冲孔|折弯|攻牙|攻丝|车削|铣削|磨削|滚齿|钻孔|焊接|点焊|铆接|压铆|组装|装配|清洗|阳极|氧化|电镀|喷涂|热处理|淬火|回火|检验|包装|丝印|移印|镭雕|拉丝|抛光|去毛刺|倒角|沉头|锪孔|激光|线切割|慢走丝|电火花|CNC|SMT|回流焊|波峰焊|点胶|老化|测试|烧录|工序|工步/i

const PROCESS_KEYWORDS = [
  ['激光切割', /激光切割|激光下料/],
  ['冲压', /冲压|落料|冲孔/],
  ['折弯', /折弯|弯曲|弯形/],
  ['攻牙', /攻牙|攻丝|螺纹/],
  ['沉头孔', /沉头|锪孔|埋头/],
  ['压铆', /压铆|铆接|铆钉/],
  ['焊接', /焊接|氩弧|点焊/],
  ['喷涂', /喷涂|喷粉|粉末涂装/],
  ['阳极氧化', /阳极氧化|氧化处理/],
  ['电镀', /电镀|镀锌|镀镍/],
  ['热处理', /热处理|淬火|回火/],
  ['去毛刺', /去毛刺|倒角/],
  ['组装', /组装|装配/],
]

const SURFACE_KEYWORDS = /阳极氧化|喷粉|喷涂|电镀|镀锌|导电氧化|钝化|喷砂|拉丝|烤漆|表面处理/

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function normalize(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function keyOf(value) {
  return normalize(value).toLowerCase().replace(/[\s·•:：,，/\\()（）\[\]【】]+/g, '-')
}

function unique(list) {
  return Array.from(new Set(list.filter(Boolean)))
}

function splitSpec(value) {
  const text = normalize(value)
  if (!text) return { material: '', extra: '' }
  const parts = text.split(/\s*[/／]\s*/).filter(Boolean)
  return { material: parts[0] || '', extra: parts.slice(1).join(' / ') }
}

function baseName(name) {
  return String(name || '').replace(/\.[^.]+$/, '')
}

function productNameFromFile(name) {
  return baseName(name)
    .replace(/^(bom|物料清单|bom表|明细表)[\s_-]*/i, '')
    .replace(/[\s_-]*(v|rev)[a-z0-9.]+$/i, '')
    .replace(/[_]+/g, ' ')
    .trim()
}

const GENERIC_DOC_NAME = /^(?:readme|index|notes?|todo|changelog|license|summary|report|checklist|guide|manual|spec|plan|process|procedure|template|draft|test|sample|demo|example|concept|说明|报告|方案|清单|汇总|手册|指南|规范|计划|模板|流程|工艺卡|工序卡|检验|参数卡|程序|记录|文档|评估|目录|索引|台账|总表)/i

/** 文件名是不是“文档名”而不是零件/产品名，避免把 README/清单/报告拉成产品节点。 */
function isGenericDocName(name) {
  const base = baseName(String(name || '')).trim()
  if (!base) return true
  if (GENERIC_DOC_NAME.test(base)) return true
  if (/^(?:\d{4}[-_.])?\d{2,}[-_]?\d*$/.test(base)) return false
  return false
}

/** 工艺步骤名必须像“工序名”，不能是整段说明文字；返回清洗后的名称或空串。 */
function stepLabelOf(value) {
  let text = normalize(value)
  if (!text) return ''
  text = text.replace(/[*_`#>]/g, '').trim()
  text = text.replace(/^(?:[-•▪●○]|\d+[.)、]|工序\s*\d+|OP\s*\d+)\s*/i, '').trim()
  text = text.replace(/^[：:]+|[：:]+$/g, '').trim()
  if (!text || text.length > 30) return ''
  if (/[。；;，,|]/.test(text)) return ''
  if (/^[/#]/.test(text)) return ''
  if (/^v\d+(?:\s|$)/i.test(text)) return ''
  if (/^(?:工序|工步|序号|名称|内容|设备|工时|参数|要求|备注|合计|小计|总计)$/.test(text)) return ''
  if (/^\d+(?:\.\d+)?$/.test(text)) return ''
  if (text.split(/\s+/).length > 6) return ''
  return text
}

/** 文档里的“产品”归属：明显的文档名归到 doc 节点，零件号/短件名才归产品节点。 */
function ownerOfProcessDoc(doc, explicitProduct) {
  if (explicitProduct) return { type: 'product', label: explicitProduct, key: 'product:' + keyOf(explicitProduct), props: { source: doc.name } }
  const fromFile = productNameFromFile(doc.name) || baseName(doc.name)
  const hasPartNo = /[A-Za-z]{1,6}[-_]\d{2,}/.test(baseName(doc.name))
  const generic = isGenericDocName(fromFile) || /[_ ]/.test(baseName(doc.name)) || fromFile.length > 24
  if (hasPartNo || !generic) {
    return { type: 'product', label: fromFile, key: 'product:' + (keyOf(fromFile) || keyOf(baseName(doc.name))), props: { source: doc.name } }
  }
  return { type: 'doc', label: doc.name, key: 'doc:' + doc.path, props: { source: doc.path, format: String(doc.ext || '').toUpperCase() } }
}

function cellText(value) {
  return normalize(value)
}

function matchField(header) {
  const text = keyOf(header)
  if (!text) return ''
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      const needle = keyOf(alias)
      if (!needle) continue
      if (text === needle || text.includes(needle)) return field
    }
  }
  return ''
}

function matchProcessField(header) {
  const text = keyOf(header)
  if (!text) return ''
  for (const [field, aliases] of Object.entries(PROCESS_ALIASES)) {
    for (const alias of aliases) {
      if (text === keyOf(alias)) return field
    }
  }
  for (const [field, aliases] of Object.entries(PROCESS_ALIASES)) {
    for (const alias of aliases) {
      const needle = keyOf(alias)
      if (needle && text.includes(needle)) return field
    }
  }
  return ''
}

function tablesOf(doc) {
  const meta = doc.meta || {}
  if (Array.isArray(meta.tables) && meta.tables.length) {
    return meta.tables.map((table) => ({ name: table.name || '', rows: table.rows || [] })).filter((table) => table.rows.length)
  }
  if (Array.isArray(meta.rows) && meta.rows.length) return [{ name: '', rows: meta.rows }]
  const lines = String(doc.text || '').split(/\n+/).map((line) => line.trim()).filter(Boolean)
  const withTabs = lines.filter((line) => line.includes('\t'))
  if (withTabs.length >= 2) return [{ name: '', rows: withTabs.map((line) => line.split('\t')) }]
  const pipeRows = lines
    .filter((line) => /^\|.*\|$/.test(line))
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()))
    .filter((row) => row.length >= 2 && !row.every((cell) => /^:?-{2,}:?$/.test(cell)))
  if (pipeRows.length >= 2) return [{ name: '', rows: pipeRows }]
  return []
}

function headerMap(row) {
  const map = {}
  let count = 0
  row.forEach((cell, index) => {
    const field = matchField(cell)
    if (!field || map[field] !== undefined) return
    map[field] = index
    count += 1
  })
  return { map, count }
}

function bestBomTable(doc) {
  let best = null
  for (const table of tablesOf(doc)) {
    const rows = table.rows || []
    for (let index = 0; index < Math.min(rows.length, 30); index += 1) {
      const { map, count } = headerMap(rows[index])
      if (count < 2 || map.name === undefined) continue
      const body = rows.slice(index + 1).filter((row) => row.some((cell) => cellText(cell)))
      if (!body.length) continue
      if (!best || body.length > best.rows.length) best = { rows: body, map, header: rows[index], table: table.name }
    }
  }
  return best
}

function valueOf(row, map, field) {
  const index = map[field]
  return index === undefined ? '' : cellText(row[index])
}

function productFromTable(doc, rows, map) {
  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      const cell = cellText(row[index])
      const inline = /^(产品名称|产品型号|项目名称|机型|产品)[:：]\s*(.+)$/.exec(cell)
      if (inline) return normalize(inline[2])
      if (/^(产品名称|产品型号|项目名称|机型|产品)$/.test(cell)) {
        const next = row.slice(index + 1).map(cellText).find(Boolean)
        if (next) return next
      }
    }
  }
  if (map && map.name !== undefined) {
    const fromName = rows.map((row) => valueOf(row, map, 'name')).find(Boolean)
    if (fromName && /产品|机箱|机柜|组件|总成/.test(fromName) && rows.length <= 3) return fromName
  }
  const fromFile = productNameFromFile(doc.name)
  return fromFile || baseName(doc.name)
}

function analyzeBom(doc) {
  const best = bestBomTable(doc)
  if (!best) return null
  const { rows, map } = best
  const product = productFromTable(doc, rows, map)
  const productKey = 'product:' + (keyOf(product) || 'unnamed')
  const bomKey = 'bom:' + doc.path
  const nodes = []
  const edges = []
  const chunks = []
  const records = []
  const materialLabels = new Set()
  let skipped = 0

  nodes.push({ id: productKey, type: 'product', label: product, docPaths: [doc.path], props: { source: 'BOM' } })
  nodes.push({ id: bomKey, type: 'bom', label: doc.name, docPaths: [doc.path], props: { rows: rows.length, header: best.header.join(' / ') } })
  edges.push({ source: productKey, target: bomKey, type: 'has_bom', label: 'BOM' })

  for (const row of rows) {
    const partNo = valueOf(row, map, 'partNo')
    const name = valueOf(row, map, 'name')
    if (!partNo && !name) { skipped += 1; continue }
    if (/^(合计|小计|总计|total)$/i.test(name) || /^(合计|小计|总计)$/.test(partNo)) { skipped += 1; continue }
    const spec = valueOf(row, map, 'spec')
    const rawMaterial = valueOf(row, map, 'material') || spec
    const { material, extra } = splitSpec(rawMaterial)
    const qty = valueOf(row, map, 'qty')
    const unit = valueOf(row, map, 'unit')
    const version = valueOf(row, map, 'version')
    const supply = valueOf(row, map, 'supply')
    const supplier = valueOf(row, map, 'supplier')
    const processText = valueOf(row, map, 'process')
    const note = valueOf(row, map, 'note')
    const label = name || partNo
    const partKey = 'part:' + (keyOf(partNo) || keyOf(name))
    const props = { partNo, name, material, extra, qty, unit, version, supply, supplier, note, role: 'BOM 行', source: 'BOM' }
    nodes.push({ id: partKey, type: 'part', label, docPaths: [doc.path], props })
    edges.push({ source: bomKey, target: partKey, type: 'lists', label: '列出' })
    edges.push({ source: productKey, target: partKey, type: 'contains', label: '包含' })
    if (material) {
      const materialKey = 'material:' + keyOf(material)
      materialLabels.add(material)
      nodes.push({ id: materialKey, type: 'material', label: material, props: {} })
      edges.push({ source: partKey, target: materialKey, type: 'uses', label: '材料' })
    }
    if (extra) {
      const surfaceKey = 'process:' + keyOf(extra)
      nodes.push({ id: surfaceKey, type: 'process', label: extra, props: { kind: '表面处理' } })
      edges.push({ source: partKey, target: surfaceKey, type: 'surface', label: '表面' })
    }
    for (const process of unique(String(processText || '').split(/[、,，/／]/).map(normalize))) {
      if (!process) continue
      const processKey = 'process:' + keyOf(process)
      nodes.push({ id: processKey, type: 'process', label: process, props: { kind: '工艺' } })
      edges.push({ source: partKey, target: processKey, type: 'requires', label: '工艺' })
    }
    const line = [
      '## BOM 行 · ' + label,
      '- 物料编码：' + (partNo || '未填'),
      '- 名称：' + (name || '未填'),
      '- 材料：' + (material || '未填'),
      extra ? '- 规格/表面：' + extra : '',
      qty ? '- 数量：' + qty + (unit ? ' ' + unit : '') : '',
      version ? '- 版本：' + version : '',
      supply ? '- 供应类型：' + supply : '',
      supplier ? '- 供应商：' + supplier : '',
      processText ? '- 工艺：' + processText : '',
      note ? '- 备注：' + note : '',
      '- 所属产品：' + product,
      '- 来源：' + doc.path,
    ].filter(Boolean).join('\n')
    chunks.push({ title: 'BOM 行 · ' + label, text: line, part: 'kg:bom-row' })
    records.push({ kind: 'part', partKey, label, props })
    if (chunks.length >= MAX_BOM_ROWS + 2) break
  }

  const names = records.map((item) => item.label).filter(Boolean)
  chunks.unshift({
    title: 'BOM 概况 · ' + product,
    text: [
      '## BOM 概况',
      '- 产品：' + product,
      '- 文件：' + doc.path,
      '- 零件行数：' + records.length + (skipped ? '（跳过 ' + skipped + ' 个汇总行）' : ''),
      '- 表头：' + best.header.map(cellText).filter(Boolean).join(' / '),
      '- 材料：' + Array.from(materialLabels).slice(0, 20).join('、'),
      '- 零件清单：' + names.slice(0, 80).join('、') + (names.length > 80 ? ' 等' : ''),
    ].join('\n'),
    part: 'kg:bom',
  })
  chunks.push({
    title: '产品构成 · ' + product,
    text: [
      '## 产品构成',
      '- 产品：' + product,
      '- 零件：' + names.length + ' 种',
      '- 明细：' + names.slice(0, 120).join('、'),
      '- 来源：' + doc.path,
    ].join('\n'),
    part: 'kg:product',
  })

  return { kind: 'bom', product, chunks, nodes, edges, records }
}

function detectMaterial(text) {
  const hit = /(?<![A-Za-z0-9])(SECC|SPCC|SGCC|SPHC|SUS\s?\d{3}|AL\s?\d{4}(?:-T\d+)?|\d{4}-T\d+|Q235|Q345|DC0\d|DC1\d|304|316L)(?![A-Za-z0-9])/i.exec(String(text || ''))
  return hit ? hit[1].replace(/\s+/g, ' ').toUpperCase() : ''
}

function countOf(entities, name) {
  const list = Array.isArray(entities) ? entities : []
  const hit = list.find((item) => Array.isArray(item) && String(item[0]).toUpperCase() === name)
  return hit ? Number(hit[1]) || 0 : 0
}

function matches(text, pattern) {
  const out = []
  const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g')
  let hit
  while ((hit = regex.exec(text))) {
    if (hit[0]) out.push(hit[0])
    if (out.length > 40) break
  }
  return unique(out)
}

function detectProcesses(text) {
  const source = String(text || '')
  return PROCESS_KEYWORDS.filter(([, pattern]) => pattern.test(source)).map(([name]) => name)
}

function analyzeDrawing(doc) {
  const meta = doc.meta || {}
  const fields = meta.titleFields || {}
  const body = [doc.text, meta.interpretation && meta.interpretation.summary, JSON.stringify(meta.titleFields || {})].join(' ')
  const detectedNo = /(?:图号|料号|零件号|drawing\s*no)[:：]?\s*([A-Z0-9][A-Z0-9._-]{2,32})/i.exec(body)
  const partNo = normalize(fields.partNo) || (detectedNo ? detectedNo[1] : '')
  const partName = normalize(fields.partName) || baseName(doc.name)
  const explicitMaterial = /(?:材料|材质|material)[:：]\s*([^\n，。;；]{2,46})/i.exec(body)
  const materialText = normalize(fields.material) || normalize(explicitMaterial && explicitMaterial[1]) || detectMaterial(body)
  const split = splitSpec(materialText)
  const material = split.material
  const extra = split.extra || matches(body, SURFACE_KEYWORDS).slice(0, 1).join(' ')
  const counts = meta.entities || []
  const circles = countOf(counts, 'CIRCLE')
  const arcs = countOf(counts, 'ARC')
  const dims = countOf(counts, 'DIMENSION')
  const lines = countOf(counts, 'LINE')
  const polylines = countOf(counts, 'LWPOLYLINE') + countOf(counts, 'POLYLINE')
  const inserts = countOf(counts, 'INSERT')
  const diameters = (meta.circleDiameters || []).map(([diameter, count]) => 'Φ' + diameter + '×' + count)
  const threads = matches(body, /(?<![A-Za-z0-9])M\d+(?:\.\d+)?(?:[×x*]\d+(?:\.\d+)?)?/g)
  const bends = matches(body, /(?:折弯|弯曲)[^，。；\n]{0,20}|R\s?\d+(?:\.\d+)?/g).slice(0, 10)
  const slots = /腰形孔|长圆孔|长孔|槽/.test(body)
  const surface = matches(body, SURFACE_KEYWORDS).slice(0, 6)
  const processes = unique(detectProcesses(body).concat(surface))
  const partKey = 'part:' + (keyOf(partNo) || keyOf(partName) || keyOf(baseName(doc.name)))
  const drawingKey = 'drawing:' + doc.path
  const nodes = []
  const edges = []
  const chunks = []
  const props = {
    partNo, name: partName, material, extra,
    drawing: doc.path, format: doc.ext, scale: fields.scale || '', sheet: fields.sheet || '',
    size: meta.sizeMm || '', units: meta.units || '', confidence: doc.confidence || '',
  }
  nodes.push({ id: partKey, type: 'part', label: partName, docPaths: [doc.path], props })
  nodes.push({
    id: drawingKey, type: 'drawing', label: doc.name, docPaths: [doc.path],
    props: { format: doc.ext, partNo, partName, scale: fields.scale || '', sheet: fields.sheet || '', size: meta.sizeMm || '', entities: counts.slice(0, 8) },
  })
  edges.push({ source: partKey, target: drawingKey, type: 'has_drawing', label: '图纸' })
  if (material) {
    const materialKey = 'material:' + keyOf(material)
    nodes.push({ id: materialKey, type: 'material', label: material, props: {} })
    edges.push({ source: partKey, target: materialKey, type: 'uses', label: '材料' })
  }

  const featureList = []
  if (circles) featureList.push({ kind: 'hole', label: '孔位', count: circles, detail: diameters.join('、') })
  if (dims) featureList.push({ kind: 'dimension', label: '尺寸标注', count: dims, detail: '' })
  if (lines + polylines) featureList.push({ kind: 'contour', label: '轮廓线', count: lines + polylines, detail: '' })
  if (inserts) featureList.push({ kind: 'block', label: '图块引用', count: inserts, detail: (meta.blocks || []).slice(0, 8).join('、') })
  if (threads.length) featureList.push({ kind: 'thread', label: '螺纹/牙孔', count: threads.length, detail: threads.join('、') })
  if (bends.length) featureList.push({ kind: 'bend', label: '折弯', count: bends.length, detail: bends.join('、') })
  if (slots) featureList.push({ kind: 'slot', label: '槽/腰形孔', count: 1, detail: '' })
  if (arcs) featureList.push({ kind: 'arc', label: '圆弧/圆角', count: arcs, detail: '' })

  for (const feature of featureList) {
    const featureKey = drawingKey + ':feature:' + feature.kind
    nodes.push({
      id: featureKey, type: 'feature', label: feature.label,
      props: { count: feature.count, detail: feature.detail, drawing: doc.path },
    })
    edges.push({ source: drawingKey, target: featureKey, type: 'has_feature', label: feature.label })
  }
  for (const process of processes) {
    const processKey = 'process:' + keyOf(process)
    nodes.push({ id: processKey, type: 'process', label: process, props: { kind: '工艺线索' } })
    edges.push({ source: partKey, target: processKey, type: 'requires', label: '工艺' })
  }

  const profile = [
    '## 零件画像 · ' + partName,
    '- 图号/料号：' + (partNo || '未填'),
    '- 图纸：' + doc.path,
    '- 格式：' + doc.ext,
    material ? '- 材料：' + material : '',
    extra ? '- 规格/表面：' + extra : '',
    fields.scale ? '- 比例：' + fields.scale : '',
    meta.sizeMm ? '- 图形外包尺寸：' + meta.sizeMm : '',
    meta.units ? '- 单位：' + meta.units : '',
    '- 图纸类型：' + (meta.interpretation ? meta.interpretation.kind : '二维工程图'),
  ].filter(Boolean).join('\n')
  chunks.push({ title: '零件画像 · ' + partName, text: profile, part: 'kg:part' })

  const featureText = [
    '## 制造特征 · ' + partName,
    '- 图纸：' + doc.path,
    '- 孔位（圆）：' + circles + (diameters.length ? '；直径 ' + diameters.join('、') : ''),
    '- 螺纹/牙孔：' + (threads.length ? threads.join('、') : '未识别'),
    '- 折弯/弯曲：' + (bends.length ? bends.join('、') : '未识别'),
    '- 槽/腰形孔：' + (slots ? '有' : '未识别'),
    '- 尺寸标注：' + dims,
    '- 图块引用：' + inserts + ((meta.blocks || []).length ? '；' + meta.blocks.slice(0, 10).join('、') : ''),
  ].join('\n')
  chunks.push({ title: '制造特征 · ' + partName, text: featureText.slice(0, MAX_FEATURE_TEXT * 4), part: 'kg:feature' })

  if (processes.length) {
    chunks.push({
      title: '工艺线索 · ' + partName,
      text: ['## 工艺线索', '- 零件：' + partName, '- 工艺：' + processes.join('、'), '- 来源：' + doc.path].join('\n'),
      part: 'kg:process',
    })
  }

  return { kind: 'drawing', partKey, partName, partNo, chunks, nodes, edges }
}

function processStepsOf(doc) {
  const steps = []
  const seen = new Set()
  const push = (seq, name, extra = {}) => {
    const label = stepLabelOf(name)
    if (!label || seen.has(label)) return
    seen.add(label)
    steps.push({ seq: String(seq || steps.length + 1), name: label, equipment: extra.equipment || '', time: extra.time || '', params: extra.params || '' })
  }
  const tables = tablesOf(doc)
  for (const table of tables) {
    let header = null
    for (let index = 0; index < Math.min(table.rows.length, 12); index += 1) {
      const map = {}
      let count = 0
      table.rows[index].forEach((cell, cellIndex) => {
        const field = matchProcessField(cell)
        if (field && map[field] === undefined) { map[field] = cellIndex; count += 1 }
      })
      const hasProcessShape = map.name !== undefined && (map.seq !== undefined || map.equipment !== undefined || map.time !== undefined)
      if (count >= 2 && hasProcessShape) { header = { index, map }; break }
    }
    if (!header) continue
    for (const row of table.rows.slice(header.index + 1)) {
      const name = valueOf(row, header.map, 'name')
      const seq = valueOf(row, header.map, 'seq')
      if (!name && !seq) continue
      push(seq || steps.length + 1, name || seq, {
        equipment: valueOf(row, header.map, 'equipment'),
        time: valueOf(row, header.map, 'time'),
        params: valueOf(row, header.map, 'params'),
      })
      if (steps.length >= MAX_STEPS) break
    }
    if (steps.length) break
  }
  if (steps.length) return steps

  const lines = String(doc.text || '').split(/\n+/).map(normalize).filter(Boolean)
  const processDoc = /工艺|工序|process|route|流程|作业|sop/i.test(String(doc.name || '') + ' ' + String(doc.path || ''))
  for (const line of lines) {
    if (!/[→⇒]|->/.test(line)) continue
    const items = line.split(/\s*(?:→|⇒|->|—>)\s*/).map(stepLabelOf).filter(Boolean)
    if (items.length < 2) continue
    const hinted = items.filter((item) => PROCESS_STEP_HINT.test(item)).length
    // 非工艺文档里的箭头链必须大部分像工序名，避免把 API 路由/版本对比当成工艺路线
    if (!processDoc && hinted < Math.max(2, Math.ceil(items.length * 0.6))) continue
    items.forEach((item, index) => push(index + 1, item))
    return steps.slice(0, MAX_STEPS)
  }
  for (const line of lines) {
    const hit = /(?:工序|工步|OP)\s*[0-9]{1,3}\s*[:：]?\s*(.{1,80})/i.exec(line)
    if (hit) push(steps.length + 1, hit[1])
  }
  return steps.slice(0, MAX_STEPS)
}

function productInfoOf(doc) {
  const text = String(doc.text || '')
  const found = []
  const labels = ['产品名称', '产品型号', '项目名称', '机型', '客户']
  for (const label of labels) {
    const inline = new RegExp(label + '\\s*[:：]\\s*([^\\n]{1,40})').exec(text)
    if (inline) found.push({ label, value: normalize(inline[1]) })
  }
  return found
}

function analyzeProcess(doc) {
  const steps = processStepsOf(doc)
  const productInfo = productInfoOf(doc)
  // 只有“真的抽到工序步骤”或“有明确产品信息”的文档才进图谱，避免技术说明里出现关键词就造节点。
  if (!steps.length && !productInfo.length) return null
  const explicit = productInfo.find((item) => item.label === '产品名称' || item.label === '产品型号' || item.label === '机型')
  const owner = ownerOfProcessDoc(doc, explicit && explicit.value)
  const processes = detectProcesses(doc.text)
  const route = steps.map((step) => step.name)
  const nodes = []
  const edges = []
  const chunks = []
  nodes.push({ id: owner.key, type: owner.type, label: owner.label, docPaths: [doc.path], props: owner.props })

  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index]
    const key = 'process:' + keyOf(step.name)
    nodes.push({
      id: key, type: 'process', label: step.name,
      props: { seq: step.seq, equipment: step.equipment, time: step.time, params: step.params, source: doc.path },
    })
    edges.push({ source: owner.key, target: key, type: 'requires', label: '工艺' })
    if (index > 0) {
      const previous = 'process:' + keyOf(steps[index - 1].name)
      edges.push({ source: previous, target: key, type: 'next', label: '下一步' })
    }
  }
  // 工艺关键词只作为路线的补充线索，最多 8 个，避免一个文档挂几十条边。
  let keywordCount = 0
  for (const process of processes) {
    if (route.includes(process)) continue
    if (keywordCount >= 8) break
    const key = 'process:' + keyOf(process)
    nodes.push({ id: key, type: 'process', label: process, props: { kind: '工艺线索' } })
    edges.push({ source: owner.key, target: key, type: 'requires', label: '工艺' })
    keywordCount += 1
  }

  if (steps.length) {
    const summary = [
      '## 工艺路线 · ' + owner.label,
      '- 文件：' + doc.path,
      '- 工序数：' + steps.length,
      '- 路线：' + route.join(' → '),
    ].join('\n')
    chunks.push({ title: '工艺路线 · ' + owner.label, text: summary, part: 'kg:route' })
    const table = ['| 工序 | 名称 | 设备 | 工时 | 参数 |', '| --- | --- | --- | --- | --- |']
    for (const step of steps.slice(0, 80)) {
      table.push('| ' + [step.seq, step.name, step.equipment, step.time, step.params].map((item) => String(item || '').replace(/\|/g, '/')).join(' | ') + ' |')
    }
    chunks.push({ title: '工序明细 · ' + owner.label, text: table.join('\n'), part: 'kg:step' })
  }
  for (const info of productInfo) {
    chunks.push({
      title: '产品信息 · ' + info.value,
      text: ['## 产品信息', '- ' + info.label + '：' + info.value, '- 来源：' + doc.path].join('\n'),
      part: 'kg:product',
    })
    nodes.push({ id: 'product:' + keyOf(info.value), type: 'product', label: info.value, docPaths: [doc.path], props: { [info.label]: info.value } })
    edges.push({ source: 'product:' + keyOf(info.value), target: owner.key, type: 'alias', label: '同一产品' })
  }

  return { kind: 'process', product: owner.label, chunks, nodes, edges, steps }
}

function analyzeDoc(doc) {
  const chunks = []
  const nodes = []
  const edges = []
  const analyses = []
  if (doc && doc.meta && doc.meta.ai && doc.meta.ai.isManufacturing === false) {
    return { chunks, nodes, edges, analyses }
  }
  if (doc && doc.meta && doc.meta.engineering) {
    return { chunks, nodes, edges, analyses }
  }
  const ext = String(doc.ext || '').toLowerCase()
  const isBom = ext === 'xlsx' || ext === 'csv' || ext === 'tsv' || /bom|物料清单|明细表/i.test(doc.name)
  if (isBom) {
    const bom = analyzeBom(doc)
    if (bom) analyses.push(bom)
  }
  if (doc.kind === 'drawing') {
    analyses.push(analyzeDrawing(doc))
  } else if (doc.kind === 'doc' && analyses.length === 0) {
    // 图片/截图即使有 OCR 文本也不进工艺图谱，避免把界面截图里的词当成工序。
    const process = analyzeProcess(doc)
    if (process) analyses.push(process)
  }
  for (const analysis of analyses) {
    if (!analysis) continue
    chunks.push(...analysis.chunks)
    nodes.push(...analysis.nodes)
    edges.push(...analysis.edges)
  }
  return { chunks, nodes, edges, analyses: analyses.filter(Boolean) }
}

function mergeNode(map, node) {
  const existing = map.get(node.id)
  if (!existing) {
    map.set(node.id, {
      id: node.id,
      type: node.type,
      label: node.label || node.id,
      props: Object.assign({}, node.props || {}),
      docPaths: Array.from(new Set(node.docPaths || [])),
    })
    return
  }
  if (!existing.label && node.label) existing.label = node.label
  existing.props = Object.assign({}, existing.props, node.props || {})
  existing.docPaths = Array.from(new Set(existing.docPaths.concat(node.docPaths || [])))
}

function buildGraph(analyses, dataset) {
  const nodes = new Map()
  const edges = new Map()
  for (const analysis of analyses) {
    if (!analysis) continue
    for (const node of analysis.nodes || []) mergeNode(nodes, node)
    for (const edge of analysis.edges || []) {
      if (!edge || !edge.source || !edge.target || edge.source === edge.target) continue
      const key = edge.source + '|' + edge.type + '|' + edge.target
      if (!edges.has(key)) edges.set(key, { source: edge.source, target: edge.target, type: edge.type, label: edge.label || edge.type })
    }
  }
  // 图纸标题栏没有图号时，用同名把「零件画像」与 BOM 行连起来（不强行合并属性）。
  const partsByName = new Map()
  for (const node of nodes.values()) {
    if (node.type !== 'part') continue
    const name = keyOf((node.props && node.props.name) || node.label)
    if (!name) continue
    const list = partsByName.get(name) || []
    list.push(node)
    partsByName.set(name, list)
  }
  for (const list of partsByName.values()) {
    if (list.length < 2) continue
    const canonical = list.find((node) => node.props && node.props.partNo) || list[0]
    for (const node of list) {
      if (node.id === canonical.id) continue
      const key = node.id + '|same_as|' + canonical.id
      if (!edges.has(key)) edges.set(key, { source: node.id, target: canonical.id, type: 'same_as', label: '同名' })
    }
  }
  const degree = new Map()
  for (const edge of edges.values()) {
    degree.set(edge.source, (degree.get(edge.source) || 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) || 0) + 1)
  }
  let nodeList = Array.from(nodes.values())
  if (nodeList.length > MAX_NODES) {
    nodeList = nodeList
      .sort((a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0))
      .slice(0, MAX_NODES)
  }
  const keep = new Set(nodeList.map((node) => node.id))
  const edgeList = Array.from(edges.values()).filter((edge) => keep.has(edge.source) && keep.has(edge.target)).slice(0, MAX_EDGES)
  const stats = { nodes: nodeList.length, edges: edgeList.length, types: {} }
  for (const node of nodeList) stats.types[node.type] = (stats.types[node.type] || 0) + 1
  return {
    version: KG_VERSION,
    generatedAt: new Date().toISOString(),
    dataset: dataset ? { id: dataset.id, name: dataset.name } : null,
    nodes: nodeList,
    edges: edgeList,
    stats,
  }
}

module.exports = { KG_VERSION, analyzeDoc, buildGraph, analyzeBom, analyzeDrawing, analyzeProcess }
