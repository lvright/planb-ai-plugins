'use strict'

/**
 * 知识库 AI 内容分析：按格式组织抽取内容交给宿主模型，输出统一结构与语义分段
 *
 * 模型只依据确定性抽取与 OCR 文本做归纳；调用失败或返回非法 JSON 时由调用方回退规则抽取。
 * 普通图片、截图、图标与网页素材会被归为非制造资料，避免被文件名或 OCR 关键词误判成零件图。
 */

const AI_PROMPT_VERSION = 3
const MAX_CONTEXT_CHARS = 9000
const MAX_AI_CHUNKS = 8
const MAX_CHUNK_CHARS = 900
const MAX_LIST_ITEMS = 24
const MAX_AI_ROWS = 60

const FEATURE_LABELS = {
  hole: '孔',
  pocket: '口袋/槽',
  step: '台阶',
  passage: '通道',
  chamfer: '倒角',
  fillet: '圆角',
}

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'])
const MODEL_EXTENSIONS = new Set(['step', 'stp', 'iges', 'igs', 'stl'])
const DRAWING_EXTENSIONS = new Set(['dxf', 'dwg', 'svg'])
let engineeringModule = null
try { engineeringModule = require('./engineering') } catch { engineeringModule = null }

const FORMAT_GUIDES = {
  drawing2d: '这是二维工程图/图纸。请按标题栏、文字、尺寸标注、孔位与图层信息整理：documentType 写具体图纸类型（零件图/装配图/钣金图/加工图/非制造图纸等）；product、drawingNo、parts、materials、dimensions 优先从标题栏与图纸文字中抽取；chunks 建议围绕图纸概览、标题栏、尺寸与公差、技术要求、工艺路线、待确认项来分，但只输出原文有依据的类别。如果它实际是普通截图、海报或非制造图纸，isManufacturing 必须为 false。',
  model3d: '这是三维模型（STEP/IGES/STL）。输入可能包含 OCP/OCCT 读取的真实几何统计（外包尺寸、体积、表面积、实体/壳/面/边数量、曲面类型与孔候选）以及几何规则识别的加工特征清单（孔、口袋/槽、台阶、通道、倒角、圆角，含直径/深度/外廓/置信度），也可能只有文件头与实体计数。依据实际提供的数字和特征清单归纳模型类型、零件/装配关系、加工特征与待确认项；没有给出的信息不要编造。信息不足时把 confidence 设为 low 并在 notes 里说明。chunks 建议围绕模型结构、零件与装配、几何统计、加工特征、制造关注点、待确认项来分。',
  image: '这是图片。如果消息附带了图片，请直接看图片并说明图形是什么（graphicType 写具体类型：零件照片/工程图纸/三维渲染/软件界面截图/Logo/图标/网页配图/手绘草图等，visualSummary 描述画面主体、视角、结构、可见文字与用途），并结合 OCR 文本、文件名与路径判断。软件界面/ERP 截图、网页截图、Logo、图标、照片、演示配图等一律 isManufacturing=false，documentType 写明具体是什么图片，product、drawingNo、parts、materials、dimensions、process、features 必须全部为空；只有图片或 OCR 明确出现工程图纸标题栏、图号、材料、尺寸公差、技术要求等制造特征时，才 isManufacturing=true 并抽取字段。普通图片的 chunks 只做内容主题、图片类型或画面描述的简短分段，不要输出制造工艺类内容。没有附带图片时只能依据 OCR 文本与路径，不能假装看懂了图像内容。',
  pdf: '这是 PDF。如果消息附带 PDF 首页图像，请结合页面图像说明版面和图形是什么（graphicType 与 visualSummary），再结合文本层/OCR 判断是工程图纸、扫描图纸、工艺文件、BOM 还是普通文档；不要把普通说明文档硬套成制造图纸。没有附带图像时只依据文本层/OCR。',
  pcb: '这是 PCB / 电子设计工程文件（KiCad、立创EDA、Gerber、Excellon 钻孔、网表、叠层或工程设置）。请按工程名/板名、板层与叠层、板框尺寸、板厚、器件位号与型号、封装、网络、走线/过孔统计、设计规则来整理。documentType 写具体类型（如 KiCad PCB 版图 / 原理图 / Gerber 光绘 / Excellon 钻孔 / Gerber 作业单 / 网表）；product 写板名或工程名，不要把位号当产品；parts 可列器件位号；materials 可写基材/阻焊/表面处理等原文出现的材料；dimensions 写板框尺寸、板厚、线宽线距等；features 写层数、网络、关键器件、接口或钻孔统计。没有数据的层叠/工艺/DRC 结论不要编造；Gerber/钻孔只有图层统计，不能推断电路功能。',
  plc: '这是 PLC 项目或 PLC 程序源码（.plc、ST、SCL、IL、LD、FBD、AWL、L5X 等）。请按控制器/项目名、IO 地址与注释、软元件（M/T/C/D）、梯形图支路与输出逻辑、程序块、变量声明、仿真场景/断言来整理。documentType 写具体类型（如 PLC 梯形图项目 / PLC ST 程序 / PLC 指令表）；product 写项目/设备归属（没有就留空）；process 可写动作顺序或工艺步骤；features 写 IO 点数、定时器/计数器、互锁或安全回路线索。不要编造地址或宣称程序已通过验证/可直接下载；这不是实际 PLC 编译或安全验收。',
  cnc: '这是 CNC 加工程序或刀位文本（G 代码、Sinumerik MPF/SPF、海德汉 .hnc、APT/CL 等）。请按程序名/程序号、单位与坐标模式、工件坐标系、刀具 T、主轴转速 S、进给 F、G/M 代码、钻孔/铣削循环、注释里的工序或图纸信息来整理。documentType 写具体类型（如 CNC G 代码 / Sinumerik 主程序 / APT 刀位数据）；parts 可列刀具；dimensions 可写刀具直径、坐标范围等原文数字；process 写文件注明的工序；features 写刀具/循环/G 代码统计。这是文本统计，不是刀路仿真或上机验证，不得推断没出现的加工结果。',
  document: '这是文档或表格。根据主题、章节、工序、物料或质量要求做语义分段；普通说明、新闻、代码等资料不要硬套制造字段与工艺分段。',
}

function compactText(value, limit) {
  const text = String(value === undefined || value === null ? '' : value).replace(/\u0000/g, '').trim()
  if (!limit || text.length <= limit) return text
  return text.slice(0, limit)
}

function stringValue(value, limit) {
  if (typeof value === 'string') return compactText(value, limit)
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function stringList(value, limit, itemLimit) {
  const out = []
  const seen = new Set()
  const source = Array.isArray(value) ? value : (typeof value === 'string' ? value.split(/[\n,，、;；]/) : [])
  for (const item of source) {
    const text = stringValue(item, itemLimit)
    if (!text || seen.has(text)) continue
    seen.add(text)
    out.push(text)
    if (out.length >= limit) break
  }
  return out
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    if (['true', 'yes', '1', '是'].includes(text)) return true
    if (['false', 'no', '0', '否'].includes(text)) return false
  }
  return null
}

function confidenceOf(value) {
  const text = String(value || '').trim().toLowerCase()
  if (text === 'high' || text === '高') return 'high'
  if (text === 'medium' || text === '中') return 'medium'
  return 'low'
}

function formatFamilyOf(doc) {
  const ext = String((doc && doc.ext) || '').trim().toLowerCase()
  if (IMAGE_EXTENSIONS.has(ext)) return 'image'
  if (MODEL_EXTENSIONS.has(ext)) return 'model3d'
  if (DRAWING_EXTENSIONS.has(ext)) return 'drawing2d'
  if (ext === 'pdf') return 'pdf'
  if (engineeringModule && engineeringModule.PCB_FORMATS[ext]) return 'pcb'
  if (engineeringModule && engineeringModule.PLC_FORMATS[ext]) return 'plc'
  if (engineeringModule && engineeringModule.CNC_FORMATS[ext]) return 'cnc'
  return 'document'
}

function metaValueLine(label, value) {
  if (value === undefined || value === null || value === '') return ''
  if (Array.isArray(value)) {
    if (!value.length) return ''
    const text = value.slice(0, MAX_AI_ROWS).map((item) => (typeof item === 'string' ? item : JSON.stringify(item))).join('、')
    return label + '：' + compactText(text, 1200)
  }
  if (typeof value === 'object') return label + '：' + compactText(JSON.stringify(value), 1600)
  return label + '：' + compactText(value, 1200)
}

function recognitionSummary(doc) {
  const meta = (doc && doc.meta) || {}
  const recognition = meta.recognition && typeof meta.recognition === 'object' ? meta.recognition : null
  if (!recognition) return ''
  const view = {
    product: recognition.product || '',
    drawingNo: recognition.drawingNo || '',
    parts: Array.isArray(recognition.parts) ? recognition.parts.slice(0, 20) : [],
    materials: Array.isArray(recognition.materials) ? recognition.materials.slice(0, 12) : [],
    dimensions: Array.isArray(recognition.dimensions) ? recognition.dimensions.slice(0, 24) : [],
    size: recognition.size || '',
    confidence: recognition.confidence || 'low',
    sources: Array.isArray(recognition.sources) ? recognition.sources : [],
  }
  const hasValue = view.product || view.drawingNo || view.parts.length || view.materials.length || view.dimensions.length || view.size
  if (!hasValue) return ''
  return compactText(JSON.stringify(view), 1800)
}

/** 把特征实例转成一行提示词，保留直径/深度/外廓/置信度 */
function featurePromptLine(item) {
  if (!item || typeof item !== 'object') return ''
  const name = FEATURE_LABELS[item.class] || item.class || '特征'
  const bits = [name]
  if (item.diameterMm !== undefined && item.diameterMm !== null) bits.push('直径 Φ' + item.diameterMm + ' mm')
  if (item.depthMm !== undefined && item.depthMm !== null) bits.push('深 ' + item.depthMm + ' mm')
  if (Array.isArray(item.extentMm)) bits.push('外廓 ' + item.extentMm.join(' × ') + ' mm')
  if (item.faceCount !== undefined) bits.push('面数 ' + item.faceCount)
  if (item.openings !== undefined && item.openings !== null) bits.push('开口 ' + item.openings)
  bits.push('置信度 ' + (item.confidence === 'high' ? '高' : item.confidence === 'medium' ? '中' : '低'))
  return bits.join('，')
}

function buildContext(doc, family) {
  const meta = (doc && doc.meta) || {}
  const lines = []
  lines.push('文件名：' + compactText(doc.name || '', 200))
  lines.push('相对路径：' + compactText(doc.rel || doc.path || '', 300))
  lines.push('格式：' + String(doc.ext || '').toUpperCase() + '（' + compactText(doc.kind || '', 20) + '）')
  if (doc.extractor) lines.push('抽取器：' + compactText(doc.extractor, 80))
  if (doc.confidence) lines.push('规则抽取置信度：' + doc.confidence)
  if (doc.note) lines.push('抽取提示：' + compactText(doc.note, 300))
  const addMeta = (label, value) => {
    const line = metaValueLine(label, value)
    if (line) lines.push(line)
  }
  if (family === 'image') {
    addMeta('像素尺寸', meta.dimensions)
    addMeta('图片格式', meta.format)
    addMeta('OCR 状态', meta.ocrState || meta.ocrReason || '')
  }
  if (family === 'drawing2d') {
    addMeta('版本/格式', [meta.release, meta.format].filter(Boolean).join(' '))
    addMeta('标题栏字段', meta.titleFields)
    addMeta('标题栏字段名', meta.fieldLabels)
    addMeta('图形外包尺寸', meta.geometry && meta.geometry.size)
    addMeta('图幅', meta.size)
    addMeta('单位', meta.units)
    addMeta('图层数', meta.layerCount)
    addMeta('文字实体数', meta.textCount)
    addMeta('几何摘要', meta.geometry ? { holes: meta.geometry.holes, dimensions: meta.geometry.dimensions, outlines: meta.geometry.outlines, arcs: meta.geometry.arcs, processRoute: meta.geometry.processRoute } : '')
    addMeta('已抽取文字分组', meta.textGroups ? { tech: (meta.textGroups.tech || []).slice(0, 20), process: (meta.textGroups.process || []).slice(0, 20), labels: (meta.textGroups.labels || []).slice(0, 30), numbers: (meta.textGroups.numbers || []).slice(0, 40) } : '')
    addMeta('图上文字摘要', meta.interpretation)
  }
  if (family === 'model3d') {
    addMeta('Schema/版本', meta.schema || meta.version)
    addMeta('单位', meta.units)
    addMeta('模型外包尺寸', meta.sizeMm)
    if (meta.bboxNote) addMeta('尺寸提示', meta.bboxNote)
    addMeta('实体数', meta.bodies)
    addMeta('三角面片', meta.triangles)
    addMeta('零件名（来自文件）', meta.parts)
    addMeta('是否装配', meta.isAssembly)
    addMeta('PRODUCT 记录数', meta.productCount)
    addMeta('实体类型统计', meta.entities)
    addMeta('导出工具', meta.preprocessor)
    addMeta('说明', meta.description)
    if (meta.modelGeometry && typeof meta.modelGeometry === 'object') {
      const geometry = meta.modelGeometry
      addMeta('OCP 几何引擎', geometry.engine)
      addMeta('OCP 外包尺寸（mm）', geometry.bboxMm)
      addMeta('OCP 体积（mm³）', geometry.volumeMm3)
      addMeta('OCP 表面积（mm²）', geometry.areaMm2)
      addMeta('OCP 拓扑数量', { solids: geometry.solidCount, shells: geometry.shellCount, faces: geometry.faceCount, edges: geometry.edgeCount })
      addMeta('OCP 曲面类型', geometry.surfaceTypes)
      addMeta('OCP 圆柱面数量', geometry.cylinderFaces)
      addMeta('OCP 孔候选', geometry.holes)
      addMeta('OCP 加工特征统计', geometry.featureCounts)
      if (Array.isArray(geometry.features) && geometry.features.length) {
        const featureLines = geometry.features.slice(0, 60).map(featurePromptLine).filter(Boolean)
        const summary = featureLines.join('；')
        lines.push('OCP 加工特征清单（' + geometry.features.length + ' 个，最多列前 60 个）：' + compactText(summary, 2400))
      } else if (geometry.featureCounts && Object.keys(geometry.featureCounts).length) {
        lines.push('OCP 加工特征清单：只有统计，没有具体实例')
      } else {
        lines.push('OCP 加工特征清单：未识别到孔/口袋/台阶/通道/倒角/圆角特征')
      }
      if (Array.isArray(geometry.featureWarnings) && geometry.featureWarnings.length) {
        lines.push('OCP 特征识别提示：' + compactText(geometry.featureWarnings.slice(0, 4).join('；'), 600))
      }
      lines.push('提示：OCP 几何统计与加工特征清单来自真实几何读取与几何规则识别；特征可能受清理/装配影响，未列出的信息不要编造。')
    } else {
      lines.push('提示：以上是文件头与实体统计，没有真实几何拓扑与逐面尺寸。')
    }
  }
  if (family === 'pdf' || family === 'document') {
    addMeta('标题', meta.title)
    addMeta('页数', meta.pages)
    addMeta('工作表', meta.sheets)
    addMeta('缺字形数', meta.missingGlyphs)
  }
  if (family === 'pcb') {
    const pcb = meta.pcb && typeof meta.pcb === 'object' ? meta.pcb : {}
    addMeta('PCB/EDA 格式', pcb.format)
    addMeta('工程/板名', pcb.title)
    addMeta('铜层数', pcb.copperLayerCount)
    addMeta('板厚 mm', pcb.thicknessMm)
    addMeta('板框 mm', pcb.bboxMm || pcb.sizeMm)
    addMeta('板层', pcb.copperLayers)
    addMeta('器件数量', pcb.footprintCount || pcb.componentCount)
    addMeta('器件摘要', Array.isArray(pcb.components) ? pcb.components.slice(0, 40).map((item) => [item.ref, item.value, item.footprint].filter(Boolean).join(' ')) : '')
    addMeta('网络', Array.isArray(pcb.nets) ? pcb.nets.slice(0, 60) : '')
    addMeta('叠层', Array.isArray(pcb.stackup) ? pcb.stackup.slice(0, 20) : '')
    addMeta('PCB 抽取警告', pcb.warnings)
  }
  if (family === 'plc' || family === 'cnc') addMeta('程序摘要', meta.program)
  const recognition = recognitionSummary(doc)
  if (recognition) lines.push('规则抽取候选（可能有误，请依据原文核对）：' + recognition)
  if (meta.ocr && meta.ocr.chars) lines.push('OCR：' + compactText((meta.ocr.engine || 'macOS Vision') + ' 识别 ' + meta.ocr.chars + ' 字', 120))
  const text = compactText(doc.text, 6000)
  if (text) {
    lines.push('', '抽取文字/OCR 文本：', text)
  } else if (family === 'image') {
    lines.push('', 'OCR 文本：无（OCR 不可用，或图片里没有识别到文字）。请只根据文件名、路径与图片元数据判断，无法判断就降低置信度。')
  } else {
    lines.push('', '抽取文字/OCR 文本：无')
  }
  const context = lines.join('\n')
  if (context.length <= MAX_CONTEXT_CHARS) return context
  return context.slice(0, MAX_CONTEXT_CHARS) + '\n…（内容过长已截断）'
}

function systemPrompt() {
  return [
    '你是制造企业知识库的资料分析员，负责把图纸、三维模型、图片和工艺文档整理成可检索的知识。',
    '只输出一个 JSON 对象，不要 Markdown、不要解释、不要代码块标记。',
    '规则：',
    '1. 只能依据用户提供的抽取内容判断和归纳；没有出现的图号、尺寸、材料、工序、孔位不能编造，不确定就留空字符串或空数组，并把 confidence 设为 low。',
    '2. 先判断是否属于制造资料。普通软件截图、网页截图、图标、Logo、照片、演示配图等不是制造资料：isManufacturing=false，documentType 写明它们是什么，product/drawingNo/parts/materials/dimensions/process/features 全部为空，chunks 只做类型或主题的简短分段。',
    '3. 只有包含工程图纸、三维模型、零件/装配、BOM、工艺/质量文件等制造资料特征时 isManufacturing=true。',
    '4. chunks 是按资料类型组织的语义分段，每段独立可读、可检索；提炼准确信息，不要整段照抄原文；普通图片与非制造文档不要生成制造工艺类分段。',
    '5. 输出固定 JSON 结构：{"isManufacturing": boolean, "documentType": string, "graphicType": string, "visualSummary": string, "summary": string, "product": string, "drawingNo": string, "parts": string[], "materials": string[], "dimensions": string[], "process": string[], "features": string[], "confidence": "high"|"medium"|"low", "notes": string[], "chunks": [{"title": string, "text": string}]}。',
    '6. 有图像输入时：graphicType 写图形/页面主体类型，visualSummary 写画面里实际看到的主体、结构、文字和用途；没有图像输入时这两项留空，不要编造图像内容。',
    '7. PCB/EDA 工程、PLC 程序与 CNC 加工程序同样属于制造资料，但只能依据给定文本归纳；不要编造层叠、接线、地址、刀路或验证结论。',
  ].join('\n')
}

function buildMessages(doc, options = {}) {
  const family = formatFamilyOf(doc)
  const guide = FORMAT_GUIDES[family] || FORMAT_GUIDES.document
  const imageCount = Array.isArray(options.images) ? options.images.length : 0
  const prompt = [
    '请分析下面这份知识库文件，返回 JSON。',
    '格式要求：' + guide,
    '严格要求：只依据给定内容；缺失信息不要补造；chunks 控制在 3 到 6 段、每段简明扼要。',
    ...(imageCount ? ['本次消息附带 ' + imageCount + ' 张图像（图片文件或 PDF 首页渲染图）；请结合图像填写 graphicType 与 visualSummary。'] : []),
    '',
    '文件抽取内容：',
    buildContext(doc, family),
  ].join('\n')
  return { system: systemPrompt(), prompt, family }
}

function parseJsonObject(text) {
  let raw = String(text || '').trim()
  if (!raw) return null
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {
    // 模型偶尔在 JSON 前后加说明文字，继续尝试截取首尾大括号
  }
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1))
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {
    return null
  }
  return null
}

function normalizeChunks(value) {
  const out = []
  if (!Array.isArray(value)) return out
  for (const item of value) {
    if (!item) continue
    let title = ''
    let text = ''
    if (typeof item === 'string') {
      text = compactText(item, MAX_CHUNK_CHARS)
    } else if (typeof item === 'object') {
      title = compactText(item.title || item.name || item.label || '', 60)
      text = compactText(item.text || item.content || item.summary || '', MAX_CHUNK_CHARS)
    }
    if (!text) continue
    out.push({ title: title || ('分段 ' + (out.length + 1)), text })
    if (out.length >= MAX_AI_CHUNKS) break
  }
  return out
}

function normalizeAiResult(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('AI 返回结果不是对象')
  const flag = parseBoolean(raw.isManufacturing)
  const hasManufacturingFields = Boolean(
    stringValue(raw.product || raw.productName, 120) ||
    stringValue(raw.drawingNo || raw.partNo || raw.code, 120) ||
    stringList(raw.parts, 1, 80).length ||
    stringList(raw.materials, 1, 60).length
  )
  const isManufacturing = flag === null ? hasManufacturingFields : flag
  const normalized = {
    isManufacturing,
    documentType: stringValue(raw.documentType || raw.type, 80),
    graphicType: stringValue(raw.graphicType || raw.graphic || raw.imageType, 80),
    visualSummary: stringValue(raw.visualSummary || raw.visualDescription || raw.imageDescription, 800),
    summary: stringValue(raw.summary || raw.description, 1200),
    product: stringValue(raw.product || raw.productName, 120),
    drawingNo: stringValue(raw.drawingNo || raw.partNo || raw.code, 120),
    parts: stringList(raw.parts, MAX_LIST_ITEMS, 80),
    materials: stringList(raw.materials, 12, 60),
    dimensions: stringList(raw.dimensions, MAX_LIST_ITEMS, 60),
    process: stringList(raw.process, MAX_LIST_ITEMS, 80),
    features: stringList(raw.features, MAX_LIST_ITEMS, 80),
    confidence: confidenceOf(raw.confidence),
    notes: stringList(raw.notes, 12, 200),
    chunks: normalizeChunks(raw.chunks),
  }
  if (!normalized.isManufacturing) {
    normalized.product = ''
    normalized.drawingNo = ''
    normalized.parts = []
    normalized.materials = []
    normalized.dimensions = []
    normalized.process = []
    normalized.features = []
  }
  if (!normalized.chunks.length && normalized.summary) {
    normalized.chunks.push({ title: normalized.isManufacturing ? '内容要点' : '内容摘要', text: normalized.summary })
  }
  return normalized
}

function aiSignature(model) {
  return 'kb-ai-v' + AI_PROMPT_VERSION + (model ? ':' + String(model) : '')
}

function hasFreshAnalysis(doc, signature) {
  const ai = doc && doc.meta && doc.meta.ai
  if (!ai || typeof ai !== 'object') return false
  return ai.signature === signature
}

function mergeRecognition(doc, ai) {
  const meta = (doc && doc.meta) || {}
  let base = meta.recognitionBase
  if (!base || typeof base !== 'object') {
    const current = meta.recognition && typeof meta.recognition === 'object' ? meta.recognition : {}
    base = {
      product: current.product || '',
      parts: Array.isArray(current.parts) ? current.parts.slice() : [],
      materials: Array.isArray(current.materials) ? current.materials.slice() : [],
      drawingNo: current.drawingNo || '',
      dimensions: Array.isArray(current.dimensions) ? current.dimensions.slice() : [],
      size: current.size || '',
      confidence: current.confidence || 'low',
      sources: Array.isArray(current.sources) ? current.sources.filter((source) => source !== 'ai') : [],
    }
    if (Array.isArray(current.related)) base.related = current.related.slice()
    meta.recognitionBase = base
  }
  const baseSources = Array.isArray(base.sources) ? base.sources : []
  const related = Array.isArray(base.related) ? base.related.slice() : []
  const sources = Array.from(new Set([...baseSources, 'ai']))
  if (ai.isManufacturing === false) {
    return {
      product: '',
      parts: [],
      materials: [],
      drawingNo: '',
      dimensions: [],
      size: '',
      confidence: 'low',
      sources,
      related,
      isManufacturing: false,
      documentType: ai.documentType || '',
      summary: ai.summary || '',
      process: [],
      features: [],
      notes: ai.notes || [],
    }
  }
  const rank = { low: 0, medium: 1, high: 2 }
  const confidence = (rank[ai.confidence] || 0) >= (rank[base.confidence] || 0) ? (ai.confidence || base.confidence) : base.confidence
  return {
    product: ai.product || base.product || '',
    parts: ai.parts && ai.parts.length ? ai.parts : (base.parts || []),
    materials: ai.materials && ai.materials.length ? ai.materials : (base.materials || []),
    drawingNo: ai.drawingNo || base.drawingNo || '',
    dimensions: ai.dimensions && ai.dimensions.length ? ai.dimensions : (base.dimensions || []),
    size: base.size || '',
    confidence: confidence || 'low',
    sources,
    related,
    isManufacturing: true,
    documentType: ai.documentType || '',
    summary: ai.summary || '',
    process: ai.process || [],
    features: ai.features || [],
    notes: ai.notes || [],
  }
}

function applyAiToDoc(doc, ai, info = {}) {
  if (!doc || !ai) return doc
  if (!doc.meta || typeof doc.meta !== 'object') doc.meta = {}
  doc.meta.recognition = mergeRecognition(doc, ai)
  if (doc.kind === 'drawing' && (ai.documentType || ai.summary)) {
    doc.meta.interpretation = {
      kind: ai.documentType || '',
      summary: ai.summary || '',
      source: 'ai',
    }
  }
  doc.meta.ai = Object.assign({}, ai, {
    version: AI_PROMPT_VERSION,
    signature: info.signature || aiSignature(info.model || ''),
    model: info.model || '',
    analyzedAt: new Date().toISOString(),
  })
  return doc
}

function aiChunks(doc) {
  const ai = doc && doc.meta && doc.meta.ai
  if (!ai || typeof ai !== 'object') return []
  const lines = ['## AI 资料解析']
  if (ai.documentType) lines.push('- 资料类型：' + ai.documentType)
  if (ai.graphicType) lines.push('- 图形类型：' + ai.graphicType)
  if (ai.visualSummary) lines.push('- 画面描述：' + ai.visualSummary)
  if (typeof ai.isManufacturing === 'boolean') lines.push('- 制造资料：' + (ai.isManufacturing ? '是' : '否'))
  if (ai.product) lines.push('- 产品/图名：' + ai.product)
  if (ai.drawingNo) lines.push('- 图号/料号：' + ai.drawingNo)
  if (ai.parts && ai.parts.length) lines.push('- 零件/部件：' + ai.parts.join('、'))
  if (ai.materials && ai.materials.length) lines.push('- 材料：' + ai.materials.join('、'))
  if (ai.dimensions && ai.dimensions.length) lines.push('- 关键尺寸：' + ai.dimensions.join('、'))
  if (ai.process && ai.process.length) lines.push('- 工艺/工序：' + ai.process.join('、'))
  if (ai.features && ai.features.length) lines.push('- 结构/特征：' + ai.features.join('、'))
  if (ai.summary) lines.push('- 内容摘要：' + ai.summary)
  if (ai.notes && ai.notes.length) lines.push('- 说明：' + ai.notes.join('；'))
  lines.push('- 解析置信度：' + (ai.confidence === 'high' ? '高' : ai.confidence === 'medium' ? '中' : '低'))
  const chunks = [{
    title: doc.name + ' · AI 资料解析',
    text: lines.join('\n'),
    part: 'ai',
  }]
  for (const item of ai.chunks || []) {
    if (!item || !item.text) continue
    chunks.push({
      title: doc.name + ' · AI · ' + (item.title || '内容分段'),
      text: '## ' + (item.title || '内容分段') + '\n' + item.text,
      part: 'ai',
    })
  }
  return chunks
}

async function analyzeDocWithModel(model, doc, options = {}) {
  if (!model || typeof model.complete !== 'function') throw new Error('宿主没有提供模型服务')
  const messages = buildMessages(doc, options)
  const answer = await model.complete({
    system: messages.system,
    prompt: messages.prompt,
    temperature: 0.1,
    maxTokens: 2400,
    ...(options.model ? { model: options.model } : {}),
    ...(Array.isArray(options.images) && options.images.length ? { images: options.images } : {}),
  })
  const parsed = parseJsonObject(answer)
  if (!parsed) throw new Error('AI 返回内容不是合法 JSON')
  return normalizeAiResult(parsed)
}

module.exports = {
  AI_PROMPT_VERSION,
  aiSignature,
  analyzeDocWithModel,
  aiChunks,
  applyAiToDoc,
  buildMessages,
  formatFamilyOf,
  hasFreshAnalysis,
  normalizeAiResult,
  parseJsonObject,
}
