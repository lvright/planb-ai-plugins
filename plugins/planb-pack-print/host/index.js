/**
 * planb-pack-print 宿主入口。
 *
 * 八个工具共用同一条交付链路：参数化盒型或上传 SVG 刀版 → 规格/刀版解析 → 几何/折叠树（SVG 无树）
 * → 工艺预检/分色图 → 拼版/开纸（轮廓级自检）→ 印刷工艺/BOM/报价 → 2D/3D 图纸 → .pack 预览与报告。
 * 产物全部写入当前会话工作区的 pack/<name>/，不写插件目录；报价与工艺是规则估算，输出中必须保留
 * assumptions / warnings / boundaries。
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import nodePath from 'node:path'
import * as catalog from './catalog.js'
import { normalizeSpec, validateSpec, describeSpec } from './spec.js'
import { buildBox } from './box.js'
import { buildImposition } from './imposition.js'
import { buildDielineFiles, buildImpositionFiles, buildCuttingPlanSvg } from './drawings.js'
import { meshToObj, meshToStl } from './mesh-export.js'
import { sizeText, stockText } from './preflight.js'
import { assemblePlan } from './assemble.js'
import { buildScene, previewBox } from './preview.js'
import { buildReport } from './report.js'
import { MAX_PREVIEW_BYTES, PLUGIN_VERSION, REPORT_SCHEMA, DEFAULT_SUBDIR } from './contracts.js'
import { PACK_TOOL_DEFINITIONS, REFERENCE } from './tool-definitions.js'
import { analyzeSvg } from './svg-import.js'
import { buildProcessDrawings } from './process-drawings.js'
import { buildSvgScheme } from './svg-scheme.js'

const MAX_NAME_LENGTH = 64
const FILE_NAMES = {
  reportMarkdown: '方案说明书.md',
  reportHtml: '方案报告.html',
  quoteMarkdown: '报价单.md',
  quoteCsv: '报价明细.csv',
  bomCsv: '物料清单.csv',
  processCsv: '工艺路线.csv',
  dielineSvg: '刀模展开图.svg',
  dielineDxf: '刀模展开图.dxf',
  impositionSvg: '拼版图.svg',
  impositionDxf: '拼版图.dxf',
  cuttingSvg: '开纸图.svg',
  boxObj: '包装盒.obj',
  boxStl: '包装盒.stl',
  svgAnalysisMarkdown: '刀模预检报告.md',
}
const PROCESS_FILE_PREFIX = '特殊工艺-'
const PROCESS_KIND_LABELS = {
  foil: '烫金', uv: '局部UV', emboss: '击凸', window: '开窗',
  varnish: '上光', white: '白墨', perf: '齿线', crease: '压痕', cut: '刀线',
  bleed: '出血', glue: '粘口',
}
const DIMENSION_BASIS_LABELS = { outside: '外尺寸', inside: '内尺寸' }
const CLOSURE_LABELS = { tuck: '插口', open: '开口', slotted: '开槽', 'heat-seal': '热封', 'kiss-cut': '半穿', trim: '裁切' }
const GRAIN_AXIS_LABELS = { flatX: '横向', flatY: '纵向' }
const BOUNDARIES = [
  '仅支持产品目录中登记的盒型、软包装袋、标签和商业印品，其他结构请提供可审核的刀版图纸。',
  '纸盒按铰链折叠，膜袋按封边与折褶约束生成曲面。三维模型为成型外观示意，未求解材料回弹、热封、充填压力与接触碰撞。',
  '二维刀模图是参数化工程示意图，刀线、压痕、出血、尺寸与标题栏可读，但未做刀模桥位、弹片、清废与糊盒机参数设计；下发刀模厂前必须由结构工程师复核。',
  '拼版与开纸按经验留边、咬口与间距计算，未接入实际印刷机台、纸张库存与刀模排版软件；纹向、楞向只做规则校验，不替代打样。',
  '印刷工艺、油墨、版费、工时与整饰价格为规则估算，不含专色墨调配、打样费、加急费与运输保险；不是供应商报价单。',
  '没有结构强度、堆码、边压、耐破、运输包装测试或色彩管理仿真；瓦楞边压与耐破仅是材料参数展示。',
  '不生成平面设计或图案稿；只输出结构、拼版、工艺、物料清单与报价，画面需要用户提供设计文件。',
  '签样前需确认实际机台、刀模或制袋补偿、材料公差与成品尺寸。',
]

function pluginLogger(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function nowMs() {
  return Date.now()
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error)
}

function fail(error, started) {
  return { ok: false, output: '', error: errorMessage(error), durationMs: Math.max(0, nowMs() - started) }
}

function resolveWorkspace(runCtx) {
  const fromContext = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!fromContext) throw new Error('缺少会话工作区：包装印刷方案必须写入工作区。')
  return nodePath.resolve(fromContext)
}

function isInside(root, target) {
  const relative = nodePath.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !nodePath.isAbsolute(relative))
}

function requireWrite(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') {
    throw new Error('当前是只读权限模式：包装印刷方案需要写入工作区，请切换到可写权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || '包装方案')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || '包装方案'
}

function defaultName(spec) {
  const styleName = String(spec.styleName || '包装').replace(/[（(][A-Za-z0-9\s/]+[)）]/g, '').trim() || '包装'
  const dims = [spec.lengthMm, spec.widthMm, spec.depthMm].map((value) => Math.round(Number(value) || 0)).join('x')
  return safeName(styleName + '-' + dims, '包装方案')
}

function processLabel(process) {
  const kind = String(process && process.kind || '')
  const name = String(process && process.name || '').trim()
  if (!name || name === kind) return PROCESS_KIND_LABELS[kind] || String(process && process.label || '工艺')
  return name
}

function processFileStem(process, used) {
  const base = safeName(processLabel(process), PROCESS_KIND_LABELS[String(process && process.kind || '')] || '工艺')
  let stem = base
  let index = 2
  while (used.has(stem)) {
    stem = base + '-' + index
    index += 1
  }
  used.add(stem)
  return stem
}

function toRel(workspace, file) {
  return nodePath.relative(workspace, file).split(nodePath.sep).join('/')
}

function resolveWorkspacePath(workspace, value, label) {
  const raw = String(value || '').trim()
  if (!raw) throw new Error('缺少' + label + '路径。')
  const target = nodePath.isAbsolute(raw) ? nodePath.resolve(raw) : nodePath.resolve(workspace, raw)
  if (!isInside(workspace, target)) throw new Error(label + '路径越出当前工作区，已拒绝读取。')
  return target
}

function outputSubdir(settings) {
  const raw = settings && typeof settings.outputSubdir === 'string' ? settings.outputSubdir.trim() : ''
  const cleaned = raw.replace(/^[./\\]+/, '').replace(/[./\\]+$/, '')
  if (!cleaned || cleaned.split(/[\\/]/).some((part) => part === '..')) return DEFAULT_SUBDIR
  return cleaned
}

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function readJsonFile(file, label) {
  let text = ''
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch {
    throw new Error('读取' + label + '失败，请确认文件存在且可读。')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(label + '内容已损坏，请重新生成方案。')
  }
}

function writeJsonFile(file, value) {
  mkdirp(nodePath.dirname(file))
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8')
}

function writeTextFile(file, text) {
  mkdirp(nodePath.dirname(file))
  fs.writeFileSync(file, String(text == null ? '' : text), 'utf8')
}

function formatNumber(value, digits = 1) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')
}

function formatMoney(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return '¥' + String(Number(number.toFixed(Math.abs(number) < 10 ? 4 : 2))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function pushWarning(list, value) {
  const text = String(value || '').trim()
  if (text !== '' && !list.includes(text)) list.push(text)
}

function deliverableOf(workspace, file, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'pack-' + crypto.createHash('sha1').update(String(file) + stat.size + stat.mtimeMs).digest('hex').slice(0, 12),
      name: nodePath.basename(file),
      path: file,
      kind: 'other',
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function artifact(workspace, file, id, label, format) {
  if (!file || !fs.existsSync(file)) return null
  return { id, label, path: toRel(workspace, file), format }
}

function artifactsOf(workspace, folder, name) {
  const drawings = nodePath.join(folder, 'drawings')
  const three = nodePath.join(folder, '3d')
  const entries = [
    artifact(workspace, nodePath.join(folder, name + '.pack'), 'scene', '包装印刷交互方案', 'pack'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.reportMarkdown), 'scheme', '方案说明书', 'md'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.reportHtml), 'report-html', '方案报告', 'html'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.quoteMarkdown), 'quote', '报价单', 'md'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.quoteCsv), 'quote-csv', '报价明细', 'csv'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.bomCsv), 'bom', '物料清单', 'csv'),
    artifact(workspace, nodePath.join(folder, FILE_NAMES.processCsv), 'process', '工艺路线', 'csv'),
    artifact(workspace, nodePath.join(drawings, FILE_NAMES.dielineSvg), 'dieline-svg', '刀模展开图', 'svg'),
    artifact(workspace, nodePath.join(drawings, FILE_NAMES.dielineDxf), 'dieline-dxf', '刀模展开图', 'dxf'),
    artifact(workspace, nodePath.join(drawings, FILE_NAMES.impositionSvg), 'imposition-svg', '拼版图', 'svg'),
    artifact(workspace, nodePath.join(drawings, FILE_NAMES.impositionDxf), 'imposition-dxf', '拼版图', 'dxf'),
    artifact(workspace, nodePath.join(drawings, FILE_NAMES.cuttingSvg), 'cutting-svg', '开纸图', 'svg'),
    artifact(workspace, nodePath.join(three, FILE_NAMES.boxObj), 'box-obj', '折合状态三维模型', 'obj'),
    artifact(workspace, nodePath.join(three, FILE_NAMES.boxStl), 'box-stl', '折合状态三维模型', 'stl'),
    artifact(workspace, nodePath.join(folder, 'analysis', FILE_NAMES.svgAnalysisMarkdown), 'svg-analysis-md', '刀模预检报告', 'md'),
  ]
  // 特殊工艺分色图按实际生成结果动态加入。
  if (fs.existsSync(drawings)) {
    for (const file of fs.readdirSync(drawings).sort()) {
      if (!new RegExp('^' + PROCESS_FILE_PREFIX + '.+\\.(svg|dxf)$', 'i').test(file)) continue
      const extension = nodePath.extname(file).slice(1).toLowerCase()
      entries.push(artifact(workspace, nodePath.join(drawings, file), 'process-' + file, '特殊工艺分色图', extension))
    }
  }
  return entries.filter(Boolean)
}

function deliverableList(workspace, folder, name) {
  const drawings = nodePath.join(folder, 'drawings')
  const three = nodePath.join(folder, '3d')
  const entries = [
    [nodePath.join(folder, name + '.pack'), '包装印刷方案（右侧可预览结构、拼版、工艺、报价与风险）'],
    [nodePath.join(folder, FILE_NAMES.reportMarkdown), '方案说明书'],
    [nodePath.join(folder, FILE_NAMES.reportHtml), '方案报告'],
    [nodePath.join(folder, FILE_NAMES.quoteMarkdown), '包装报价单'],
    [nodePath.join(folder, FILE_NAMES.quoteCsv), '报价明细'],
    [nodePath.join(folder, FILE_NAMES.bomCsv), '物料清单'],
    [nodePath.join(folder, FILE_NAMES.processCsv), '工艺路线'],
    [nodePath.join(drawings, FILE_NAMES.dielineDxf), '刀模展开图（1:1 比例）'],
    [nodePath.join(drawings, FILE_NAMES.dielineSvg), '刀模展开图'],
    [nodePath.join(drawings, FILE_NAMES.impositionSvg), '拼版图'],
    [nodePath.join(drawings, FILE_NAMES.impositionDxf), '拼版图'],
    [nodePath.join(drawings, FILE_NAMES.cuttingSvg), '开纸或分切图'],
    [nodePath.join(three, FILE_NAMES.boxStl), '折合状态三维模型'],
    [nodePath.join(three, FILE_NAMES.boxObj), '折合状态三维模型'],
    [nodePath.join(folder, 'analysis', FILE_NAMES.svgAnalysisMarkdown), '刀模预检报告'],
  ]
  const drawingsDir = nodePath.join(folder, 'drawings')
  if (fs.existsSync(drawingsDir)) {
    for (const file of fs.readdirSync(drawingsDir).sort()) {
      if (!new RegExp('^' + PROCESS_FILE_PREFIX + '.+\\.(svg|dxf)$', 'i').test(file)) continue
      entries.push([nodePath.join(drawingsDir, file), '特殊工艺分色图'])
    }
  }
  const out = []
  for (const [file, description] of entries) {
    const item = deliverableOf(workspace, file, description)
    if (item) out.push(item)
  }
  return out
}

function prepareFolder(folder, overwrite) {
  if (fs.existsSync(folder)) {
    if (overwrite) fs.rmSync(folder, { recursive: true, force: true })
    else throw new Error('方案目录已存在：' + nodePath.basename(folder) + '；如需重新生成请允许覆盖，或换一个方案名称。')
  }
  mkdirp(folder)
}

function writeGeometryFiles(folder, spec, box, imposition, options = {}) {
  const warnings = []
  const drawingsDir = nodePath.join(folder, 'drawings')
  const threeDir = nodePath.join(folder, '3d')
  mkdirp(drawingsDir)
  const dielineFiles = buildDielineFiles(box, spec)
  writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.dielineSvg), dielineFiles.svg)
  writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.dielineDxf), dielineFiles.dxf)
  const impositionFiles = buildImpositionFiles(box, spec, imposition)
  writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.impositionSvg), impositionFiles.svg)
  writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.impositionDxf), impositionFiles.dxf)
  writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.cuttingSvg), impositionFiles.cuttingSvg || buildCuttingPlanSvg(box, spec, imposition))
  if (box.mesh.triangleCount && options.export3d !== false) {
    writeTextFile(nodePath.join(threeDir, FILE_NAMES.boxObj), meshToObj(box.mesh, spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm))
    writeTextFile(nodePath.join(threeDir, FILE_NAMES.boxStl), meshToStl(box.mesh, spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm))
  }
  for (const warning of [...(dielineFiles.warnings || []), ...(impositionFiles.warnings || [])]) pushWarning(warnings, warning)
  return {
    warnings,
    metrics: {
      dieline: dielineFiles.metrics || null,
      imposition: impositionFiles.metrics || null,
    },
  }
}

function sceneSummaryText(scene) {
  const spec = scene.spec || {}
  const summary = scene.summary || {}
  const imp = scene.imposition || {}
  const cost = scene.cost || {}
  const lines = [
    '包装印刷方案已生成：' + String(scene.folderRel || ''),
    '· ' + spec.styleName + '，' + sizeText(spec) + '，' + spec.boardName + '，' + spec.quantity + ' 件',
    '· 展开 ' + scene.box.flat.widthMm + ' × ' + scene.box.flat.heightMm + ' mm，' + scene.preflight.label + '，批量前需首件复核。',
    '· 印刷：' + String(scene.printing && scene.printing.methodName) + '，' + String(spec.colorSummary) + '；拼版 ' + String(imp.printSheet && imp.printSheet.name) + '，每张 ' + imp.ups + ' 件（' + imp.cols + '×' + imp.rows + '），利用率 ' + formatNumber(imp.utilizationPct) + '%',
    '· ' + stockText(imp),
    '· 报价：' + formatMoney(cost.totalCny) + '（含税），单件 ' + formatMoney(cost.unitCny) + '；交期约 ' + formatNumber(summary.leadTimeDays, 0) + ' 个工作日',
    '· 已生成刀模展开图、拼版图与' + (imp.roll ? '分切图' : '开纸图') + (scene.box.meshStats.triangles ? '、折合状态三维模型' : '') + '、物料清单、工艺路线与报价单。',
  ]
  for (const warning of (scene.warnings || []).slice(0, 4)) lines.push('· 提示：' + String(warning))
  return lines.join('\n')
}

async function generateScheme(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const normalized = normalizeSpec(args, settings)
    const validation = validateSpec(normalized)
    if (!validation.ok) {
      return {
        ok: false,
        output: '',
        error: '包装规格校验未通过：\n- ' + validation.errors.join('\n- '),
        durationMs: nowMs() - started,
        validation,
      }
    }
    const warnings = [...(normalized.warnings || []), ...(validation.warnings || [])]
    const name = safeName(args.name || defaultName(normalized), '包装方案')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    const box = buildBox(normalized, catalog)
    const imposition = buildImposition(box, normalized, catalog)
    for (const warning of box.warnings || []) pushWarning(warnings, warning)
    for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
    const plan = assemblePlan({ box, spec: normalized, imposition, catalog })
    for (const warning of plan.warnings || []) pushWarning(warnings, warning)
    prepareFolder(folder, args.overwrite === true)
    const geometryWrite = writeGeometryFiles(folder, normalized, box, imposition)
    for (const warning of geometryWrite.warnings || []) pushWarning(warnings, warning)
    const artifacts = artifactsOf(workspace, folder, name)
    const sceneFile = nodePath.join(folder, name + '.pack')
    const scene = buildScene({
      id: name,
      name,
      spec: normalized,
      box,
      imposition,
      plan,
      artifacts,
      warnings,
      boundaries: BOUNDARIES,
    })
    scene.folderRel = toRel(workspace, folder)
    const sceneText = JSON.stringify(scene) + '\n'
    if (Buffer.byteLength(sceneText, 'utf8') > MAX_PREVIEW_BYTES) {
      throw new Error('方案内容超过预览容量上限，已中止；请减少拼版候选或图纸数据后重试。')
    }
    writeTextFile(sceneFile, sceneText)
    const report = buildReport({ scene })
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportMarkdown), report.markdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportHtml), report.html || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteMarkdown), report.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.bomCsv), (report.csv && report.csv.bom) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.processCsv), (report.csv && report.csv.process) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteCsv), (report.csv && report.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec: normalized, warnings }, null, 2) + '\n')
    // 产物文件已齐全后再生成最终 artifacts，并回写 .pack 与报告，保证预览里的文件清单与磁盘一致。
    scene.artifacts = artifactsOf(workspace, folder, name)
    writeTextFile(sceneFile, JSON.stringify(scene) + '\n')
    const finalReport = buildReport({ scene })
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportMarkdown), finalReport.markdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportHtml), finalReport.html || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteMarkdown), finalReport.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.bomCsv), (finalReport.csv && finalReport.csv.bom) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.processCsv), (finalReport.csv && finalReport.csv.process) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteCsv), (finalReport.csv && finalReport.csv.quote) || '')
    writeJsonFile(nodePath.join(folder, 'report.json'), {
      schema: REPORT_SCHEMA,
      version: PLUGIN_VERSION,
      name,
      generatedAt: scene.generatedAt,
      spec: normalized,
      preflight: scene.preflight,
      summary: scene.summary,
      imposition: scene.imposition,
      printing: scene.printing,
      bom: scene.bom,
      process: scene.process,
      cost: scene.cost,
      risks: scene.risks,
      assumptions: scene.assumptions,
      warnings: scene.warnings,
      boundaries: scene.boundaries,
      artifacts: scene.artifacts,
      exportGuide: scene.exportGuide,
    })
    const deliverables = deliverableList(workspace, folder, name)
    return {
      ok: true,
      output: sceneSummaryText(scene),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
      scenePath: toRel(workspace, sceneFile),
    }
  } catch (error) {
    logger.warn('pack_scheme_generate 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

function loadScheme(workspace, value) {
  const target = resolveWorkspacePath(workspace, value, '方案文件')
  if (!fs.existsSync(target)) throw new Error('方案文件不存在：' + toRel(workspace, target))
  const extension = nodePath.extname(target).toLowerCase()
  let scene = null
  let folder = nodePath.dirname(target)
  let name = ''
  if (extension === '.pack') {
    scene = readJsonFile(target, '方案文件')
    if (!scene || scene.schema !== 'planb-pack/scene/v1') throw new Error('方案文件内容与当前版本不匹配，请重新生成方案：' + toRel(workspace, target))
    name = String(scene.name || nodePath.basename(target, '.pack'))
  } else if (nodePath.basename(target) === 'report.json') {
    const report = readJsonFile(target, '方案内部报告')
    if (!report || !report.spec) throw new Error('方案内部报告内容不完整，无法重建方案，请重新生成。')
    name = String(report.name || nodePath.basename(folder))
    scene = {
      schema: 'planb-pack/scene/v1',
      name,
      spec: report.spec,
      summary: report.summary || {},
      imposition: report.imposition || {},
      printing: report.printing || {},
      bom: report.bom || [],
      process: report.process || [],
      cost: report.cost || {},
      risks: report.risks || [],
      assumptions: report.assumptions || [],
      warnings: report.warnings || [],
      boundaries: report.boundaries || BOUNDARIES,
      artifacts: report.artifacts || [],
      exportGuide: report.exportGuide || {},
    }
  } else {
    throw new Error('只接受 .pack 方案文件，请传入方案目录中的 .pack 文件。')
  }
  if (safeName(name) !== name) throw new Error('方案名称不合法。')
  const sceneFile = extension === '.pack' ? target : nodePath.join(folder, name + '.pack')
  return { scene, folder, name, sceneFile, reportFile: nodePath.join(folder, 'report.json') }
}

function specFromScene(scene, overrides) {
  const base = scene.spec || {}
  if (base.style === 'custom-svg') return { ...base, ...overrides }
  return normalizeSpec({
    ...base, lengthMm: base.inputLengthMm ?? base.lengthMm, widthMm: base.inputWidthMm ?? base.widthMm,
    depthMm: base.inputDepthMm ?? base.depthMm, colors: base.processColors, ...overrides,
  }, {})
}

function readOriginalSvg(folder, spec, settings) {
  const input = nodePath.join(folder, 'input', 'source.svg')
  const importResult = analyzeSvg(fs.readFileSync(input, 'utf8'), {
    filename: spec.svg.filename, unitScale: spec.svg.unitScale, bleedMm: spec.bleedMm,
  })
  if (!importResult.analysis.outerClosed) throw new Error('原始刀版图纸未闭合，请重新导入。')
  return buildSvgScheme({ importResult, args: { ...spec, colors: spec.colors ?? spec.processColors }, settings, catalog })
}

function rebuildAndWrite(workspace, folder, name, spec, settings, options = {}) {
  const svg = spec.style === 'custom-svg' ? readOriginalSvg(folder, spec, settings) : null
  if (svg) spec = svg.spec
  const warnings = [...(spec.warnings || [])]
  const box = svg?.box ?? buildBox(spec, catalog)
  const imposition = buildImposition(box, spec, catalog)
  for (const warning of box.warnings || []) pushWarning(warnings, warning)
  for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
  const plan = assemblePlan({ box, spec, imposition, catalog })
  for (const warning of plan.warnings || []) pushWarning(warnings, warning)
  const geometryWrite = writeGeometryFiles(folder, spec, box, imposition, options)
  for (const warning of geometryWrite.warnings || []) pushWarning(warnings, warning)
  const artifacts = artifactsOf(workspace, folder, name)
  const scene = buildScene({
    id: name,
    name,
    spec,
    box,
    imposition,
    plan,
    artifacts,
    warnings,
    boundaries: BOUNDARIES,
  })
  if (svg) {
    scene.svgAnalysis = box.customSvg.analysis
    scene.sourceSvg = toRel(workspace, nodePath.join(folder, 'input', 'source.svg'))
  }
  scene.folderRel = toRel(workspace, folder)
  const sceneFile = nodePath.join(folder, name + '.pack')
  writeTextFile(sceneFile, JSON.stringify(scene) + '\n')
  writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec, warnings }, null, 2) + '\n')
  const report = buildReport({ scene })
  writeTextFile(nodePath.join(folder, FILE_NAMES.reportMarkdown), report.markdown || '')
  writeTextFile(nodePath.join(folder, FILE_NAMES.reportHtml), report.html || '')
  writeTextFile(nodePath.join(folder, FILE_NAMES.quoteMarkdown), report.quoteMarkdown || '')
  writeTextFile(nodePath.join(folder, FILE_NAMES.bomCsv), (report.csv && report.csv.bom) || '')
  writeTextFile(nodePath.join(folder, FILE_NAMES.processCsv), (report.csv && report.csv.process) || '')
  writeTextFile(nodePath.join(folder, FILE_NAMES.quoteCsv), (report.csv && report.csv.quote) || '')
  writeJsonFile(nodePath.join(folder, 'report.json'), {
    schema: REPORT_SCHEMA,
    version: PLUGIN_VERSION,
    name,
    generatedAt: scene.generatedAt,
    spec,
    preflight: scene.preflight,
    summary: scene.summary,
    imposition: scene.imposition,
    printing: scene.printing,
    bom: scene.bom,
    process: scene.process,
    cost: scene.cost,
    risks: scene.risks,
    assumptions: scene.assumptions,
    warnings: scene.warnings,
    boundaries: scene.boundaries,
    artifacts: scene.artifacts,
    exportGuide: scene.exportGuide,
  })
  return { scene, sceneFile, warnings, box, imposition, plan }
}

async function replanImposition(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const loaded = loadScheme(workspace, args.scheme)
    const overrides = {}
    for (const key of ['quantity', 'webWidthMm', 'repeatMm', 'sheetParent', 'layoutMode', 'printMethod', 'allowRotate', 'bleedMm', 'gapMm', 'marginMm', 'gripMm', 'region']) {
      if (args[key] !== undefined) overrides[key] = args[key]
    }
    const spec = specFromScene(loaded.scene, overrides)
    const validation = spec.style === 'custom-svg' ? { ok: true } : validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '重算拼版校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const rebuilt = rebuildAndWrite(workspace, loaded.folder, loaded.name, spec, settings, { export3d: false })
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '拼版与开纸已重算：' + toRel(workspace, loaded.folder) + '\n' + sceneSummaryText(rebuilt.scene),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    logger.warn('pack_imposition_replan 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

async function quoteTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const loaded = loadScheme(workspace, args.scheme)
    const overrides = {}
    for (const key of ['quantity', 'region', 'printMethod', 'colors', 'spotColors', 'finishings']) {
      if (args[key] !== undefined) overrides[key] = args[key]
    }
    if (typeof args.note === 'string' && args.note.trim()) overrides.notes = args.note.trim()
    const spec = specFromScene(loaded.scene, overrides)
    const validation = spec.style === 'custom-svg' ? { ok: true } : validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '重算报价校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const rebuilt = rebuildAndWrite(workspace, loaded.folder, loaded.name, spec, settings, { export2d: false, export3d: false })
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '报价已重算：' + toRel(workspace, loaded.folder) + ' · ' + rebuilt.scene.preflight.label + '\n· 订单：' + formatNumber(spec.quantity, 0) + ' 件；地区：' + String(spec.regionName) + '；印刷：' + String(rebuilt.scene.printing.methodName) + ' / ' + spec.colorSummary + '\n· 总价：' + formatMoney(rebuilt.scene.cost.totalCny) + '（含税），单件 ' + formatMoney(rebuilt.scene.cost.unitCny) + '，一次性工装摊销 ' + formatMoney(rebuilt.scene.cost.toolingPerUnitCny) + '/件\n· 交期：约 ' + formatNumber(rebuilt.scene.summary.leadTimeDays, 0) + ' 个工作日',
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    logger.warn('pack_quote 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

async function export2dTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const loaded = loadScheme(workspace, args.scheme)
    const spec = specFromScene(loaded.scene, {})
    const validation = spec.style === 'custom-svg' ? { ok: true } : validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '图纸重建校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const box = spec.style === 'custom-svg' ? readOriginalSvg(loaded.folder, spec, settings).box : buildBox(spec, catalog)
    const imposition = buildImposition(box, spec, catalog)
    const dielineFiles = buildDielineFiles(box, spec)
    const impositionFiles = buildImpositionFiles(box, spec, imposition)
    const drawingsDir = nodePath.join(loaded.folder, 'drawings')
    writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.dielineSvg), dielineFiles.svg)
    writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.dielineDxf), dielineFiles.dxf)
    writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.impositionSvg), impositionFiles.svg)
    writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.impositionDxf), impositionFiles.dxf)
    if (args.includeCutting !== false) writeTextFile(nodePath.join(drawingsDir, FILE_NAMES.cuttingSvg), impositionFiles.cuttingSvg || buildCuttingPlanSvg(box, spec, imposition))
    const artifacts = artifactsOf(workspace, loaded.folder, loaded.name)
    loaded.scene.box = previewBox(box, spec)
    loaded.scene.imposition = imposition
    loaded.scene.artifacts = artifacts
    writeTextFile(loaded.sceneFile, JSON.stringify(loaded.scene) + '\n')
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '二维图纸已重建：' + toRel(workspace, drawingsDir) + '\n· 刀模展开图：' + (dielineFiles.metrics ? dielineFiles.metrics.widthMm + ' × ' + dielineFiles.metrics.heightMm + ' mm，1:1 比例' : '已输出') + '\n· 拼版：' + imposition.printSheet.name + '，每张 ' + imposition.ups + ' 件\n· 开纸图：' + (args.includeCutting === false ? '已跳过' : '已输出') + '\n· 三维模型、物料清单与报价未改动。',
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    logger.warn('pack_2d_export 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

async function export3dTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const loaded = loadScheme(workspace, args.scheme)
    const spec = specFromScene(loaded.scene, {})
    const validation = spec.style === 'custom-svg' ? { ok: true } : validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '三维模型重建校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    if (['label', 'commercial'].includes(spec.family) || spec.style === 'custom-svg') throw new Error('平面印品与上传刀版仅支持二维图纸，无法生成三维模型。')
    const box = buildBox(spec, catalog)
    const formats = Array.isArray(args.formats) && args.formats.length > 0 ? args.formats : ['obj', 'stl']
    const threeDir = nodePath.join(loaded.folder, '3d')
    const base = spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm
    const exported = []
    if (formats.includes('obj')) {
      writeTextFile(nodePath.join(threeDir, FILE_NAMES.boxObj), meshToObj(box.mesh, base))
      exported.push(FILE_NAMES.boxObj)
    }
    if (formats.includes('stl')) {
      writeTextFile(nodePath.join(threeDir, FILE_NAMES.boxStl), meshToStl(box.mesh, base))
      exported.push(FILE_NAMES.boxStl)
    }
    loaded.scene.box = previewBox(box, spec)
    loaded.scene.artifacts = artifactsOf(workspace, loaded.folder, loaded.name)
    writeTextFile(loaded.sceneFile, JSON.stringify(loaded.scene) + '\n')
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    const size = box.mesh.bbox.max.map((value, index) => Number(value) - Number(box.mesh.bbox.min[index] || 0))
    return {
      ok: true,
      output: '三维模型已重建：' + toRel(workspace, threeDir) + '\n· 模型为完全折合状态，共 ' + box.mesh.triangleCount + ' 个面片\n· 外形尺寸：' + size.map((value) => formatNumber(value, 1)).join(' × ') + ' mm\n· 已生成：' + exported.join('、') + '；仅描述成型外观，不含装配约束。',
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    logger.warn('pack_3d_export 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

function referenceTool(args) {
  const section = String(args.section || '').trim()
  if (!section || section === 'overview') return { ok: true, output: REFERENCE }
  const map = { styles: 2, materials: 3, imposition: 4, printing: 5, outputs: 6, workflow: 7, boundaries: 8 }
  const index = map[section]
  if (!index) throw new Error('未知章节：' + section + '；可用章节：概览、产品结构、材料、开纸与拼版、印刷与整饰、工具与产物、工作流程、能力边界。')
  const lines = REFERENCE.split('\n')
  const start = lines.findIndex((line) => line.startsWith('## ' + index + '. '))
  if (start < 0) return { ok: true, output: REFERENCE }
  let end = lines.length
  for (let cursor = start + 1; cursor < lines.length; cursor += 1) {
    if (lines[cursor].startsWith('## ')) {
      end = cursor
      break
    }
  }
  return { ok: true, output: lines.slice(start, end).join('\n').trim() }
}

function catalogTool(args) {
  const limit = Math.max(1, Math.min(80, Number(args.limit) || 30))
  const family = String(args.family || '').trim()
  const keyword = String(args.keyword || '').trim().toLowerCase()
  const match = (item) => !keyword || [item.id, item.name, item.description, item.notes].filter(Boolean).join(' ').toLowerCase().includes(keyword)
  const category = String(args.category || '').trim()
  const lines = []
  if (!category) {
    lines.push('# 包装印刷数据目录', '')
    lines.push('- 产品结构：' + catalog.STYLES.length + ' 种')
    lines.push('- 结构数据模型：' + catalog.STRUCTURES.length + ' 条（标准/特征参数/尺寸基准）')
    lines.push('- 材料：' + catalog.BOARDS.length + ' 种')
    lines.push('- 开纸规格：' + catalog.SHEET_PARENTS.length + ' 个全张，含全开/对开/四开')
    lines.push('- 印刷方式：' + Object.values(catalog.PRINT_METHODS).map((item) => item.name).join('、'))
    lines.push('- 表面整饰：' + catalog.FINISHINGS.length + ' 种')
    lines.push('- 地区费率：' + catalog.listRegions().map((item) => item.name).join('、'))
    lines.push('', '可按类别查询，并可附加产品类型与关键词筛选。')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'structures') {
    const structures = catalog.listStructures().filter(match).slice(0, limit)
    lines.push('# 结构数据模型库', '', '| 编号 | 标准/参考 | 尺寸基准 | 闭合方式 | 关键参数 | 说明 |', '| --- | --- | --- | --- | --- | --- |')
    for (const structure of structures) {
      const f = structure.features || {}
      const params = [f.glue && '粘口', f.tuck && '插口/插舌', f.dust && '防尘翼', f.major && '摇盖', f.wall && '墙板'].filter(Boolean).join('、')
      lines.push('| ' + structure.id + ' | ' + (structure.standard || '—') + ' | ' + (DIMENSION_BASIS_LABELS[structure.dimensionBasis] || structure.dimensionBasis || '外尺寸') + ' | ' + (CLOSURE_LABELS[structure.closure] || structure.closure || '—') + ' | ' + params + ' | ' + (structure.reference && structure.reference.note || '') + ' |')
    }
    if (structures.length === 0) lines.push('（无匹配结构）')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'styles') {
    lines.push('# 产品结构', '', '| 编号 | 名称 | 类别 | 默认尺寸 L×W×D | 默认数量 | 结构 |', '| --- | --- | --- | --- | --- | --- |')
    for (const style of catalog.STYLES.filter(item => (!family || item.family === family || item.families?.includes(family)) && match(item)).slice(0, limit)) {
      const dims = style.defaults
      lines.push('| ' + style.id + ' | ' + style.name + ' | ' + catalog.familyName(style.family) + ' | ' + dims.lengthMm + '×' + dims.widthMm + '×' + dims.depthMm + ' | ' + style.defaultQuantity + ' | ' + style.description + ' |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'boards') {
    const boards = catalog.BOARDS.filter((item) => (!family || item.family === family || item.families?.includes(family)) && match(item)).slice(0, limit)
    lines.push('# 材料', '', '| 编号 | 名称 | 类别 | 克重 | 厚度 | 参考价 | 印刷方式 |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const board of boards) {
      const methods = board.printMethods.map((id) => (catalog.getPrintMethod(id) || {}).name || id).join('、')
      lines.push('| ' + board.id + ' | ' + board.name + ' | ' + catalog.familyName(board.family) + ' | ' + board.gsm + ' g/m² | ' + board.caliperMm + ' mm | ' + formatMoney(catalog.boardPricePerM2(board)) + '/m² | ' + methods + ' |')
    }
    if (boards.length === 0) lines.push('（无匹配材料）')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'sheets') {
    const parents = catalog.SHEET_PARENTS.filter((item) => (!family || item.family === family || item.families?.includes(family)) && match(item)).slice(0, limit)
    lines.push('# 开纸与卷材规格', '')
    if (!family || ['flexible', 'label'].includes(family)) {
      const stocks = catalog.SHEETS_DATA.webStocks || {}
      const parts = []
      if ((!family || family === 'flexible') && Array.isArray(stocks.flexible)) parts.push('软包装常用卷宽 ' + stocks.flexible.join('、') + ' mm')
      if ((!family || family === 'label') && Array.isArray(stocks.label)) parts.push('标签常用卷宽 ' + stocks.label.join('、') + ' mm')
      if (parts.length > 0) lines.push(parts.join('；'), '')
    }
    for (const parent of parents) {
      lines.push('## ' + parent.name + '（' + parent.widthMm + ' × ' + parent.heightMm + ' mm，' + catalog.familyName(parent.family) + '，纹向轴 ' + (GRAIN_AXIS_LABELS[parent.grainAxis] || '按材料') + '）')
      for (const split of parent.splits) {
        lines.push('- ' + split.id + '：' + split.name + ' ' + split.widthMm + ' × ' + split.heightMm + ' mm，' + split.cols + '×' + split.rows + ' 开，' + split.cuts + ' 刀')
      }
      lines.push('')
    }
    return { ok: true, output: lines.join('\n').trim() }
  }
  if (category === 'print-methods') {
    lines.push('# 印刷方式', '')
    for (const method of Object.values(catalog.PRINT_METHODS).filter((item) => (!family || item.family === family || item.families?.includes(family)) && match(item)).slice(0, limit)) {
      lines.push('## ' + method.name + '（' + method.id + '，' + catalog.familyName(method.family) + '）')
      lines.push('- ' + method.description)
      if (method.speedMPerMin) lines.push('- 最大色数 ' + method.maxColors + '，速度 ' + method.speedMPerMin + ' m/min，损耗 ' + method.spoilagePct + '%')
      else lines.push('- 最小批量 ' + method.minQuantity + ' 件，最大色数 ' + method.maxColors + '，版费 ' + formatMoney(method.plateCostCny) + '/色，过版纸 ' + method.makeReadySheets + ' 张，速度 ' + method.speedSheetsPerHour + ' 张/小时，损耗 ' + method.spoilagePct + '%')
      lines.push('')
    }
    return { ok: true, output: lines.join('\n').trim() }
  }
  if (category === 'finishings') {
    const finishings = catalog.FINISHINGS.filter((item) => (!family || item.families.includes(family)) && match(item)).slice(0, limit)
    lines.push('# 表面整饰', '', '| 编号 | 名称 | 计价单位 | 单价 | 开机费 | 适用类别 |', '| --- | --- | --- | --- | --- | --- |')
    for (const item of finishings) {
      lines.push('| ' + item.id + ' | ' + item.name + ' | ' + item.unit + ' | ' + formatMoney(item.rateCny) + ' | ' + formatMoney(item.setupCny) + ' | ' + item.families.map((familyId) => catalog.familyName(familyId)).join('、') + ' |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'regions') {
    lines.push('# 地区费率', '', '| 编号 | 名称 | 印工 | 人工 | 管理费 | 利润 | 税 |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const region of catalog.listRegions().slice(0, limit)) {
      lines.push('| ' + region.id + ' | ' + region.name + ' | ' + formatMoney(region.printHourCny) + '/h | ' + formatMoney(region.laborHourCny) + '/h | ' + region.managementPct + '% | ' + region.profitPct + '% | ' + region.taxPct + '% |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  throw new Error('未知类别：' + category + '；可用类别：产品结构、结构模型、材料、开纸规格、印刷方式、表面整饰、地区费率。')
}

function svgAnalysisMarkdown(analysis, spec) {
  const verdict = analysis.verdict === 'ok' ? '通过' : analysis.verdict === 'conditional' ? '有条件通过' : '不通过'
  const severityText = (value) => value === 'high' ? '高' : value === 'medium' ? '中' : value === 'low' ? '低' : '提示'
  const kindText = (kind) => PROCESS_KIND_LABELS[kind] || kind || '其他'
  const unitText = analysis.unitText === 'MM' ? '毫米' : String(analysis.unitText || '毫米')
  const lines = [
    '# 刀模预检报告 · ' + (analysis.filename || spec.name || ''),
    '',
    '- 预检结论：' + verdict + '（' + (analysis.verdict === 'ok' ? '可进入下一步' : analysis.verdict === 'conditional' ? '需复核后进入下一步' : '暂不通过，需修正') + '）',
    '- 图纸尺寸：' + analysis.bbox.widthMm + ' × ' + analysis.bbox.heightMm + ' mm；图纸单位：' + unitText,
    '- 刀线总长：' + analysis.cutLengthMm + ' mm；压痕总长：' + analysis.creaseLengthMm + ' mm；图形数量：' + analysis.pathCount + ' 个；孔洞：' + analysis.holes + ' 个',
    '- 材料面积（外轮廓减孔洞）：' + (analysis.materialAreaMm2 / 100).toFixed(1) + ' cm²',
    '- 刀线外轮廓闭合：' + (analysis.outerClosed ? '是' : '否'),
    '',
    '## 图层',
    '',
    '| 类型 | 图层名 | 数量 | 颜色 |', '| --- | --- | --- | --- |',
    ...analysis.layers.map((layer) => '| ' + kindText(layer.kind) + ' | ' + String(layer.name || '').replace(/\|/g, '\\|') + ' | ' + layer.pathCount + ' | ' + String(layer.color || '') + ' |'),
    '',
    '## 特殊工艺',
    '',
    ...(analysis.processes.length ? analysis.processes.map((process) => '- ' + kindText(process.kind) + '：' + process.name + '（' + process.pathCount + ' 个图形）') : ['- 未识别到特殊工艺图层。']),
    '',
    '## 预检发现',
    '',
    ...(analysis.findings.length ? analysis.findings.map((item) => '- [' + severityText(item.severity) + '] ' + item.title + '：' + String(item.detail || '').replace(/。$/, '') + (item.suggestion ? '；建议：' + item.suggestion : '')) : ['- 未发现规则化问题。']),
    '',
    '## 说明',
    '',
    '- 上传的刀版图纸只提供二维展开数据，没有三维折叠结构；盒高仅用于报价面积估算。',
    '- 工艺分色图按图层名称与颜色识别，正式生产前需印前、结构工程师和刀模厂复核。',
    '- 拼版与开纸按实际刀模外轮廓做异形排样，但仍需根据机台咬口、刀模与纸张复核。',
    '',
  ]
  return lines.join('\n')
}

async function svgImportTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const inputPath = resolveWorkspacePath(workspace, args.path, '刀版图纸')
    if (nodePath.extname(inputPath).toLowerCase() !== '.svg') throw new Error('只接受 SVG 格式的刀版图纸；其他格式请先转换为 SVG。')
    const stat = fs.statSync(inputPath)
    if (stat.size > 8 * 1024 * 1024) throw new Error('刀版图纸文件超过 8 MB，请简化图纸后重试。')
    const source = fs.readFileSync(inputPath, 'utf8')
    const parsed = analyzeSvg(source, {
      filename: nodePath.basename(inputPath),
      bleedMm: Number.isFinite(Number(args.bleedMm)) ? Number(args.bleedMm) : 3,
      unitScale: args.unitScale,
    })
    if (!parsed.analysis.outerClosed) {
      return { ok: false, output: '', error: '刀版图纸没有闭合的刀线外轮廓，无法拼版：' + parsed.analysis.findings.filter((item) => item.severity === 'high').map((item) => item.title).join('；'), durationMs: nowMs() - started }
    }
    const scheme = buildSvgScheme({ importResult: parsed, args, settings, catalog })
    const spec = scheme.spec
    const box = scheme.box
    const warnings = [...scheme.warnings]
    const name = safeName(args.name || '刀版包装方案', '刀版包装方案')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, args.overwrite === true)
    mkdirp(nodePath.join(folder, 'input'))
    fs.copyFileSync(inputPath, nodePath.join(folder, 'input', 'source.svg'))
    const imposition = buildImposition(box, spec, catalog)
    for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
    const plan = assemblePlan({ box, spec, imposition, catalog })
    for (const warning of plan.warnings || []) pushWarning(warnings, warning)
    const geometryWrite = writeGeometryFiles(folder, spec, box, imposition, { export3d: false })
    for (const warning of geometryWrite.warnings || []) pushWarning(warnings, warning)
    const processFiles = buildProcessDrawings(parsed.flat, { ...spec, name }, parsed.analysis)
    const drawingsDir = nodePath.join(folder, 'drawings')
    mkdirp(drawingsDir)
    const usedStems = new Set()
    for (const process of processFiles) {
      const stem = processFileStem(process, usedStems)
      writeTextFile(nodePath.join(drawingsDir, PROCESS_FILE_PREFIX + stem + '.svg'), process.svg)
      writeTextFile(nodePath.join(drawingsDir, PROCESS_FILE_PREFIX + stem + '.dxf'), process.dxf)
    }
    const analysisDir = nodePath.join(folder, 'analysis')
    mkdirp(analysisDir)
    writeJsonFile(nodePath.join(analysisDir, 'svg-analysis.json'), { schema: 'planb-pack/svg-analysis/v1', ...parsed.analysis })
    writeTextFile(nodePath.join(analysisDir, FILE_NAMES.svgAnalysisMarkdown), svgAnalysisMarkdown(parsed.analysis, spec))
    writeTextFile(nodePath.join(analysisDir, 'process-layer-map.txt'), processFiles.map((process) => process.id + '\t' + process.label + '\t' + process.pathCount + ' paths').join('\n') + '\n')
    const artifacts = artifactsOf(workspace, folder, name)
    const sceneFile = nodePath.join(folder, name + '.pack')
    const scene = buildScene({
      id: name, name, spec, box, imposition, plan,
      artifacts, warnings, boundaries: BOUNDARIES,
    })
    scene.folderRel = toRel(workspace, folder)
    scene.svgAnalysis = parsed.analysis
    scene.sourceSvg = toRel(workspace, inputPath)
    let sceneText = JSON.stringify(scene) + '\n'
    if (Buffer.byteLength(sceneText, 'utf8') > MAX_PREVIEW_BYTES) throw new Error('方案内容超过预览容量上限，请减少工艺图层或轮廓数量。')
    writeTextFile(sceneFile, sceneText)
    const report = buildReport({ scene })
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportMarkdown), report.markdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportHtml), report.html || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteMarkdown), report.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.bomCsv), (report.csv && report.csv.bom) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.processCsv), (report.csv && report.csv.process) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteCsv), (report.csv && report.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec, warnings }, null, 2) + '\n')
    scene.artifacts = artifactsOf(workspace, folder, name)
    writeTextFile(sceneFile, JSON.stringify(scene) + '\n')
    const finalReport = buildReport({ scene })
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportMarkdown), finalReport.markdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.reportHtml), finalReport.html || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteMarkdown), finalReport.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.bomCsv), (finalReport.csv && finalReport.csv.bom) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.processCsv), (finalReport.csv && finalReport.csv.process) || '')
    writeTextFile(nodePath.join(folder, FILE_NAMES.quoteCsv), (finalReport.csv && finalReport.csv.quote) || '')
    writeJsonFile(nodePath.join(folder, 'report.json'), {
      schema: REPORT_SCHEMA, version: PLUGIN_VERSION, name, generatedAt: scene.generatedAt,
      sourceSvg: scene.sourceSvg, svgAnalysis: parsed.analysis,
      spec, preflight: scene.preflight, summary: scene.summary, imposition: scene.imposition, printing: scene.printing,
      bom: scene.bom, process: scene.process, cost: scene.cost, risks: scene.risks,
      assumptions: scene.assumptions, warnings: scene.warnings, boundaries: scene.boundaries,
      artifacts: scene.artifacts, exportGuide: scene.exportGuide,
    })
    const findings = parsed.analysis.findings || []
    const high = findings.filter((item) => item.severity === 'high')
    const medium = findings.filter((item) => item.severity === 'medium')
    const deliverables = deliverableList(workspace, folder, name)
    const verdict = parsed.analysis.verdict === 'ok' ? '通过' : parsed.analysis.verdict === 'conditional' ? '有条件通过' : '不通过'
    const lines = [
      '刀版图纸已导入：' + toRel(workspace, inputPath),
      '· 展开尺寸：' + parsed.analysis.bbox.widthMm + ' × ' + parsed.analysis.bbox.heightMm + ' mm；预检结论：' + verdict,
      '· 刀线 ' + parsed.analysis.layers.filter((layer) => layer.kind === 'cut').reduce((sum, layer) => sum + layer.pathCount, 0) + ' 条；压痕 ' + parsed.analysis.layers.filter((layer) => layer.kind === 'crease').reduce((sum, layer) => sum + layer.pathCount, 0) + ' 条；特殊工艺 ' + parsed.analysis.processes.length + ' 层',
      '· 拼版：' + imposition.layoutLabel + '，每张 ' + imposition.ups + ' 件，利用率 ' + formatNumber(imposition.utilizationPct) + '%，纹向' + (imposition.grainOk ? '满足' : '不满足'),
      '· 预检：高风险 ' + high.length + ' 项、中风险 ' + medium.length + ' 项；' + (high.length ? '需修复后再生产' : '可进入打样复核'),
      '· 特殊工艺分色图：' + (processFiles.map((process) => process.label).join('、') || '无'),
    ]
    for (const warning of warnings.slice(0, 4)) lines.push('· 提示：' + warning)
    return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started, deliverables, deliverable: deliverables[0], scenePath: sceneFile }
  } catch (error) {
    logger.warn('pack_svg_import 失败：' + errorMessage(error))
    return fail(error, started)
  }
}

function wrap(handler) {
  return (args, runCtx) => handler(args || {}, runCtx || {})
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const logger = pluginLogger(ctx)
  const disposers = []
  const register = (definition, handler) => {
    disposers.push(ctx.tools.register({ definition, run: wrap(handler) }))
  }
  register(PACK_TOOL_DEFINITIONS.reference, (args) => referenceTool(args))
  register(PACK_TOOL_DEFINITIONS.catalog, (args) => catalogTool(args))
  register(PACK_TOOL_DEFINITIONS.generate, (args, runCtx) => generateScheme(args, runCtx, settings, logger))
  register(PACK_TOOL_DEFINITIONS.imposition, (args, runCtx) => replanImposition(args, runCtx, settings, logger))
  register(PACK_TOOL_DEFINITIONS.quote, (args, runCtx) => quoteTool(args, runCtx, settings, logger))
  register(PACK_TOOL_DEFINITIONS.export2d, (args, runCtx) => export2dTool(args, runCtx, settings, logger))
  register(PACK_TOOL_DEFINITIONS.export3d, (args, runCtx) => export3dTool(args, runCtx, settings, logger))
  register(PACK_TOOL_DEFINITIONS.svgImport, (args, runCtx) => svgImportTool(args, runCtx, settings, logger))
  logger.info('planb-pack-print 已激活（包装印刷：盒型/刀模/拼版/开纸/印刷工艺/BOM/报价）', { tools: 8 })
  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        logger.warn('planb-pack-print 工具释放失败', error)
      }
    }
  }
}

export default { apply }
