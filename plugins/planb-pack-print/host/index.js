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
import { assemblePlan } from './assemble.js'
import { buildScene } from './preview.js'
import { buildReport } from './report.js'
import { MAX_PREVIEW_BYTES, PLUGIN_VERSION, REPORT_SCHEMA, DEFAULT_SUBDIR } from './contracts.js'
import { PACK_TOOL_DEFINITIONS, REFERENCE } from './tool-definitions.js'
import { analyzeSvg } from './svg-import.js'
import { buildProcessDrawings } from './process-drawings.js'
import { buildSvgScheme } from './svg-scheme.js'

const MAX_NAME_LENGTH = 64
const BOUNDARIES = [
  '只支持 RTE/STE 插口盒、封套、瓦楞 RSC 开槽箱与浅盘/托盘；天地盖、抽屉盒、自动底、锁底、飞机盒、软包装、标签与书刊装订不在范围内。',
  '3D 模型为 OBJ/STL 三角网格，不是 STEP/B-Rep；折叠动画是刚体运动学示意，没有纸张非线性、回弹、压痕恢复、粘胶固化与碰撞检测。',
  '2D 刀模图是参数化工程示意图，刀线/压痕/出血/尺寸与标题栏可读，但未做刀模桥位、弹片、清废与糊盒机参数设计；下发刀模厂前必须由结构工程师复核。',
  '拼版/开纸按经验留边、咬口与间距计算，未接入实际印刷机台、纸张库存与刀模排版软件；纹向/楞向只做规则校验，不替代打样。',
  '印刷工艺、油墨、版费、工时与整饰价格为规则估算，不含专色墨调配、打样费、加急费与运输保险；不是供应商报价单。',
  '没有结构强度、堆码、边压/耐破、运输包装测试或色彩管理仿真；瓦楞 ECT/耐破仅是材料参数展示。',
  '不生成平面设计/图案稿；只输出结构、拼版、工艺、BOM 与报价，画面需要用户提供设计文件。',
  '所有尺寸按外尺寸与标称纸厚估算；实际成型受纸板回潮、压痕深度、糊盒机调试与模切精度影响，批量前必须打样确认。',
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
    throw new Error('当前是只读权限模式：包装印刷方案需要写工作区，请切换到 workspace-write 或更高权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || 'pack-scheme')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || 'pack-scheme'
}

function defaultName(spec) {
  return safeName(spec.style + '-' + Math.round(spec.lengthMm) + 'x' + Math.round(spec.widthMm) + 'x' + Math.round(spec.depthMm), 'pack-scheme')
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
  } catch (error) {
    throw new Error('读取' + label + '失败：' + errorMessage(error))
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(label + '不是合法 JSON：' + errorMessage(error))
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
  return '¥' + String(Math.round(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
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
    artifact(workspace, nodePath.join(folder, 'scheme.md'), 'scheme', '方案说明书', 'md'),
    artifact(workspace, nodePath.join(folder, 'report.html'), 'report-html', '自包含报告', 'html'),
    artifact(workspace, nodePath.join(folder, 'quote.md'), 'quote', '报价单', 'md'),
    artifact(workspace, nodePath.join(folder, 'report.json'), 'report-json', '结构化报告', 'json'),
    artifact(workspace, nodePath.join(drawings, 'dieline.svg'), 'dieline-svg', '刀模展开图 SVG', 'svg'),
    artifact(workspace, nodePath.join(drawings, 'dieline.dxf'), 'dieline-dxf', '刀模展开图 DXF', 'dxf'),
    artifact(workspace, nodePath.join(drawings, 'imposition.svg'), 'imposition-svg', '拼版图 SVG', 'svg'),
    artifact(workspace, nodePath.join(drawings, 'imposition.dxf'), 'imposition-dxf', '拼版图 DXF', 'dxf'),
    artifact(workspace, nodePath.join(drawings, 'cutting.svg'), 'cutting-svg', '开纸图 SVG', 'svg'),
    artifact(workspace, nodePath.join(three, 'box.obj'), 'box-obj', '盒型 3D 模型 OBJ', 'obj'),
    artifact(workspace, nodePath.join(three, 'box.stl'), 'box-stl', '盒型 3D 模型 STL', 'stl'),
    artifact(workspace, nodePath.join(folder, 'bom.csv'), 'bom', 'BOM', 'csv'),
    artifact(workspace, nodePath.join(folder, 'process.csv'), 'process', '工序路线', 'csv'),
    artifact(workspace, nodePath.join(folder, 'quote.csv'), 'quote-csv', '报价明细', 'csv'),
    artifact(workspace, nodePath.join(folder, 'analysis', 'svg-analysis.json'), 'svg-analysis', 'SVG 刀版分析', 'json'),
    artifact(workspace, nodePath.join(folder, 'analysis', 'svg-analysis.md'), 'svg-analysis-md', 'SVG 刀版分析报告', 'md'),
    artifact(workspace, nodePath.join(folder, 'analysis', 'process-layer-map.txt'), 'process-layer-map', '工艺图层映射', 'txt'),
    artifact(workspace, nodePath.join(folder, 'input', 'source.svg'), 'source-svg', '原始 SVG 刀版', 'svg'),
  ]
  // 特殊工艺分色图按实际生成结果动态加入。
  if (fs.existsSync(drawings)) {
    for (const file of fs.readdirSync(drawings).sort()) {
      if (!/^process-.+\.(svg|dxf)$/i.test(file)) continue
      const extension = nodePath.extname(file).slice(1).toLowerCase()
      entries.push(artifact(workspace, nodePath.join(drawings, file), 'process-' + file, '特殊工艺图 · ' + file, extension))
    }
  }
  return entries.filter(Boolean)
}

function deliverableList(workspace, folder, name) {
  const drawings = nodePath.join(folder, 'drawings')
  const three = nodePath.join(folder, '3d')
  const entries = [
    [nodePath.join(folder, name + '.pack'), '包装印刷方案（右侧预览：概览 / 3D 折叠 / 2D 刀模 / 拼版开纸 / 印刷工艺 / BOM / 报价 / 风险）'],
    [nodePath.join(folder, 'scheme.md'), '包装印刷方案说明书（Markdown）'],
    [nodePath.join(folder, 'report.html'), '自包含方案报告（HTML）'],
    [nodePath.join(drawings, 'dieline.dxf'), '刀模展开图（DXF，1:1 mm）'],
    [nodePath.join(drawings, 'imposition.svg'), '拼版图（SVG，含印刷标记）'],
    [nodePath.join(drawings, 'cutting.svg'), '开纸图（SVG）'],
    [nodePath.join(three, 'box.stl'), '折合状态 3D 模型（STL）'],
    [nodePath.join(three, 'box.obj'), '折合状态 3D 模型（OBJ）'],
    [nodePath.join(folder, 'quote.md'), '包装报价单（Markdown）'],
    [nodePath.join(folder, 'bom.csv'), 'BOM（CSV）'],
    [nodePath.join(folder, 'analysis', 'svg-analysis.md'), 'SVG 刀版工艺预检报告'],
  ]
  const drawingsDir = nodePath.join(folder, 'drawings')
  if (fs.existsSync(drawingsDir)) {
    for (const file of fs.readdirSync(drawingsDir).sort()) {
      if (/^process-.+\.svg$/i.test(file)) entries.push([nodePath.join(drawingsDir, file), '特殊工艺分色图 · ' + file])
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
    else throw new Error('方案目录已存在：' + nodePath.basename(folder) + '；需要重新生成请传 overwrite: true，或换一个 name。')
  }
  mkdirp(folder)
}

function writeGeometryFiles(folder, spec, box, imposition, options = {}) {
  const warnings = []
  const drawingsDir = nodePath.join(folder, 'drawings')
  const threeDir = nodePath.join(folder, '3d')
  mkdirp(drawingsDir)
  mkdirp(threeDir)
  const dielineFiles = buildDielineFiles(box, spec)
  writeTextFile(nodePath.join(drawingsDir, 'dieline.svg'), dielineFiles.svg)
  writeTextFile(nodePath.join(drawingsDir, 'dieline.dxf'), dielineFiles.dxf)
  const impositionFiles = buildImpositionFiles(box, spec, imposition)
  writeTextFile(nodePath.join(drawingsDir, 'imposition.svg'), impositionFiles.svg)
  writeTextFile(nodePath.join(drawingsDir, 'imposition.dxf'), impositionFiles.dxf)
  writeTextFile(nodePath.join(drawingsDir, 'cutting.svg'), impositionFiles.cuttingSvg || buildCuttingPlanSvg(box, spec, imposition))
  if (options.export3d !== false) {
    writeTextFile(nodePath.join(threeDir, 'box.obj'), meshToObj(box.mesh, spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm))
    writeTextFile(nodePath.join(threeDir, 'box.stl'), meshToStl(box.mesh, spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm))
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

function buildPlanFor(spec, overrides = {}) {
  const merged = { ...spec, ...overrides }
  const normalized = normalizeSpec(merged, {})
  const validation = validateSpec(normalized)
  if (!validation.ok) {
    const error = new Error('规格校验未通过：\n- ' + validation.errors.join('\n- '))
    error.validation = validation
    throw error
  }
  const warnings = [...(normalized.warnings || []), ...(validation.warnings || [])]
  const box = buildBox(normalized, catalog)
  const imposition = buildImposition(box, normalized, catalog)
  for (const warning of box.warnings || []) pushWarning(warnings, warning)
  for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
  const plan = assemblePlan({ box, spec: normalized, imposition, catalog })
  for (const warning of plan.warnings || []) pushWarning(warnings, warning)
  return { spec: normalized, box, imposition, plan, warnings }
}

function sceneSummaryText(scene) {
  const spec = scene.spec || {}
  const summary = scene.summary || {}
  const imp = scene.imposition || {}
  const cost = scene.cost || {}
  const lines = [
    '包装印刷方案已生成：' + String(scene.folderRel || ''),
    '· 盒型：' + String(spec.styleName || '') + ' ' + formatNumber(spec.lengthMm) + ' × ' + formatNumber(spec.widthMm) + ' × ' + formatNumber(spec.depthMm) + ' mm（外尺寸），纸板 ' + String(spec.boardName || '') + '，订单 ' + formatNumber(spec.quantity, 0) + ' 件',
    '· 刀模展开：' + formatNumber(scene.box && scene.box.flat && scene.box.flat.widthMm) + ' × ' + formatNumber(scene.box && scene.box.flat && scene.box.flat.heightMm) + ' mm；折合外形约 ' + formatNumber(summary.foldedSizeMm && summary.foldedSizeMm[0]) + ' × ' + formatNumber(summary.foldedSizeMm && summary.foldedSizeMm[1]) + ' × ' + formatNumber(summary.foldedSizeMm && summary.foldedSizeMm[2]) + ' mm',
    '· 印刷：' + String(scene.printing && scene.printing.methodName) + '，' + String(spec.colorSummary) + '；拼版 ' + String(imp.printSheet && imp.printSheet.name) + ' ' + imp.ups + ' ups（' + imp.cols + '×' + imp.rows + '），利用率 ' + formatNumber(imp.utilizationPct) + '%',
    '· 张数：净 ' + formatNumber(imp.sheetsRequired, 0) + ' 张，含放数 ' + formatNumber(imp.grossSheets, 0) + ' 张；开纸 ' + String(imp.parent && imp.parent.name) + ' → ' + String(imp.printSheet && imp.printSheet.name) + '，每全张出 ' + formatNumber(imp.piecesPerParent, 0) + ' 张印刷纸',
    '· 报价：' + formatMoney(cost.totalCny) + '（含税），单件 ' + formatMoney(cost.unitCny) + '；交期约 ' + formatNumber(summary.leadTimeDays, 0) + ' 个工作日',
    '· 2D：刀模 SVG/DXF、拼版 SVG/DXF、开纸 SVG；3D：OBJ/STL；另有 BOM/工序/报价 CSV 与报告',
  ]
  for (const warning of (scene.warnings || []).slice(0, 4)) lines.push('· 警告：' + String(warning))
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
    const name = safeName(args.name || defaultName(normalized), 'pack-scheme')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, args.overwrite === true)
    const box = buildBox(normalized, catalog)
    const imposition = buildImposition(box, normalized, catalog)
    for (const warning of box.warnings || []) pushWarning(warnings, warning)
    for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
    const plan = assemblePlan({ box, spec: normalized, imposition, catalog })
    for (const warning of plan.warnings || []) pushWarning(warnings, warning)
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
    const sceneText = JSON.stringify(scene, null, 2) + '\n'
    if (Buffer.byteLength(sceneText, 'utf8') > MAX_PREVIEW_BYTES) {
      throw new Error('方案 JSON 超过预览上限 2 MB，已中止；请减少拼版候选/图纸内联数据。')
    }
    writeTextFile(sceneFile, sceneText)
    const report = buildReport({ scene })
    writeTextFile(nodePath.join(folder, 'scheme.md'), report.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), report.html || '')
    writeTextFile(nodePath.join(folder, 'quote.md'), report.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'bom.csv'), (report.csv && report.csv.bom) || '')
    writeTextFile(nodePath.join(folder, 'process.csv'), (report.csv && report.csv.process) || '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (report.csv && report.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec: normalized, warnings }, null, 2) + '\n')
    // 产物文件已齐全后再生成最终 artifacts，并回写 .pack 与报告，保证预览里的文件清单与磁盘一致。
    scene.artifacts = artifactsOf(workspace, folder, name)
    writeTextFile(sceneFile, JSON.stringify(scene, null, 2) + '\n')
    const finalReport = buildReport({ scene })
    writeTextFile(nodePath.join(folder, 'scheme.md'), finalReport.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), finalReport.html || '')
    writeTextFile(nodePath.join(folder, 'quote.md'), finalReport.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'bom.csv'), (finalReport.csv && finalReport.csv.bom) || '')
    writeTextFile(nodePath.join(folder, 'process.csv'), (finalReport.csv && finalReport.csv.process) || '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (finalReport.csv && finalReport.csv.quote) || '')
    writeJsonFile(nodePath.join(folder, 'report.json'), {
      schema: REPORT_SCHEMA,
      version: PLUGIN_VERSION,
      name,
      generatedAt: scene.generatedAt,
      spec: normalized,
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
    scene = readJsonFile(target, '.pack 方案')
    if (!scene || scene.schema !== 'planb-pack/scene/v1') throw new Error('不是合法的 planb-pack/scene/v1 方案：' + toRel(workspace, target))
    name = String(scene.name || nodePath.basename(target, '.pack'))
  } else if (nodePath.basename(target) === 'report.json') {
    const report = readJsonFile(target, 'report.json')
    if (!report || !report.spec) throw new Error('report.json 缺少 spec，无法重建方案。')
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
    throw new Error('只接受 .pack 方案文件或方案目录内的 report.json。')
  }
  const sceneFile = extension === '.pack' ? target : nodePath.join(folder, name + '.pack')
  return { scene, folder, name, sceneFile, reportFile: nodePath.join(folder, 'report.json') }
}

function specFromScene(scene, overrides) {
  const base = scene.spec || {}
  return normalizeSpec({ ...base, ...overrides }, {})
}

function rebuildAndWrite(workspace, folder, name, spec, settings, options = {}) {
  const warnings = [...(spec.warnings || [])]
  const box = buildBox(spec, catalog)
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
  scene.folderRel = toRel(workspace, folder)
  const sceneFile = nodePath.join(folder, name + '.pack')
  writeTextFile(sceneFile, JSON.stringify(scene, null, 2) + '\n')
  writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec, warnings }, null, 2) + '\n')
  const report = buildReport({ scene })
  writeTextFile(nodePath.join(folder, 'scheme.md'), report.markdown || '')
  writeTextFile(nodePath.join(folder, 'report.html'), report.html || '')
  writeTextFile(nodePath.join(folder, 'quote.md'), report.quoteMarkdown || '')
  writeTextFile(nodePath.join(folder, 'bom.csv'), (report.csv && report.csv.bom) || '')
  writeTextFile(nodePath.join(folder, 'process.csv'), (report.csv && report.csv.process) || '')
  writeTextFile(nodePath.join(folder, 'quote.csv'), (report.csv && report.csv.quote) || '')
  writeJsonFile(nodePath.join(folder, 'report.json'), {
    schema: REPORT_SCHEMA,
    version: PLUGIN_VERSION,
    name,
    generatedAt: scene.generatedAt,
    spec,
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
    for (const key of ['quantity', 'sheetParent', 'layoutMode', 'printMethod', 'allowRotate', 'bleedMm', 'gapMm', 'marginMm', 'gripMm', 'region']) {
      if (args[key] !== undefined) overrides[key] = args[key]
    }
    const spec = specFromScene(loaded.scene, overrides)
    const validation = validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '重算拼版校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const rebuilt = rebuildAndWrite(workspace, loaded.folder, loaded.name, spec, settings, { export3d: false })
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '拼版与开纸已重算：' + toRel(workspace, loaded.folder) + '\n· 印刷：' + String(rebuilt.scene.printing.methodName) + '；拼版 ' + String(rebuilt.imposition.printSheet.name) + ' ' + rebuilt.imposition.ups + ' ups（' + rebuilt.imposition.cols + '×' + rebuilt.imposition.rows + '）\n· 纸张：' + String(rebuilt.imposition.parent.name) + ' → ' + String(rebuilt.imposition.printSheet.name) + '；净 ' + rebuilt.imposition.sheetsRequired + ' 张 / 含放数 ' + rebuilt.imposition.grossSheets + ' 张\n· 利用率：' + formatNumber(rebuilt.imposition.utilizationPct) + '%；纹向：' + (rebuilt.imposition.grainOk ? '满足' : '不满足（' + rebuilt.imposition.grainNote + '）') + '\n· 报价：' + formatMoney(rebuilt.scene.cost.totalCny) + '（单件 ' + formatMoney(rebuilt.scene.cost.unitCny) + '）',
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
    const validation = validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '重算报价校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const rebuilt = rebuildAndWrite(workspace, loaded.folder, loaded.name, spec, settings, { export2d: false, export3d: false })
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '报价已重算：' + toRel(workspace, loaded.folder) + '\n· 订单：' + formatNumber(spec.quantity, 0) + ' 件；地区：' + String(spec.regionName) + '；印刷：' + String(rebuilt.scene.printing.methodName) + ' / ' + spec.colorSummary + '\n· 总价：' + formatMoney(rebuilt.scene.cost.totalCny) + '（含税），单件 ' + formatMoney(rebuilt.scene.cost.unitCny) + '，一次性工装摊销 ' + formatMoney(rebuilt.scene.cost.toolingPerUnitCny) + '/件\n· 交期：约 ' + formatNumber(rebuilt.scene.summary.leadTimeDays, 0) + ' 个工作日',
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
    const spec = normalizeSpec(loaded.scene.spec || {}, {})
    const validation = validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '图纸重建校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const box = buildBox(spec, catalog)
    const imposition = buildImposition(box, spec, catalog)
    const dielineFiles = buildDielineFiles(box, spec)
    const impositionFiles = buildImpositionFiles(box, spec, imposition)
    const drawingsDir = nodePath.join(loaded.folder, 'drawings')
    writeTextFile(nodePath.join(drawingsDir, 'dieline.svg'), dielineFiles.svg)
    writeTextFile(nodePath.join(drawingsDir, 'dieline.dxf'), dielineFiles.dxf)
    writeTextFile(nodePath.join(drawingsDir, 'imposition.svg'), impositionFiles.svg)
    writeTextFile(nodePath.join(drawingsDir, 'imposition.dxf'), impositionFiles.dxf)
    if (args.includeCutting !== false) writeTextFile(nodePath.join(drawingsDir, 'cutting.svg'), impositionFiles.cuttingSvg || buildCuttingPlanSvg(box, spec, imposition))
    const artifacts = artifactsOf(workspace, loaded.folder, loaded.name)
    loaded.scene.box = box
    loaded.scene.imposition = imposition
    loaded.scene.artifacts = artifacts
    writeTextFile(loaded.sceneFile, JSON.stringify(loaded.scene, null, 2) + '\n')
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '2D 图纸已重建：' + toRel(workspace, drawingsDir) + '\n· 刀模：' + (dielineFiles.metrics ? dielineFiles.metrics.widthMm + ' × ' + dielineFiles.metrics.heightMm + ' mm，' + dielineFiles.metrics.entityCount + ' 个实体' : 'SVG/DXF') + '\n· 拼版：' + imposition.ups + ' ups / ' + imposition.printSheet.name + '\n· 开纸图：' + (args.includeCutting === false ? '已跳过' : '已输出') + '\n· 3D 与 BOM/报价未变；如需重出 3D 请用 pack_3d_export。',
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
    const spec = normalizeSpec(loaded.scene.spec || {}, {})
    const validation = validateSpec(spec)
    if (!validation.ok) return { ok: false, output: '', error: '3D 重建校验未通过：\n- ' + validation.errors.join('\n- '), durationMs: nowMs() - started }
    const box = buildBox(spec, catalog)
    const formats = Array.isArray(args.formats) && args.formats.length > 0 ? args.formats : ['obj', 'stl']
    const threeDir = nodePath.join(loaded.folder, '3d')
    const base = spec.style + '-' + spec.lengthMm + 'x' + spec.widthMm + 'x' + spec.depthMm
    if (formats.includes('obj')) writeTextFile(nodePath.join(threeDir, 'box.obj'), meshToObj(box.mesh, base))
    if (formats.includes('stl')) writeTextFile(nodePath.join(threeDir, 'box.stl'), meshToStl(box.mesh, base))
    if (!loaded.scene.box || typeof loaded.scene.box !== 'object') loaded.scene.box = {}
    loaded.scene.box.fold = box.fold
    loaded.scene.box.mesh = box.mesh
    loaded.scene.box.meshStats = { vertices: box.mesh.vertexCount, triangles: box.mesh.triangleCount, bboxMm: box.mesh.bbox }
    loaded.scene.artifacts = artifactsOf(workspace, loaded.folder, loaded.name)
    writeTextFile(loaded.sceneFile, JSON.stringify(loaded.scene, null, 2) + '\n')
    const deliverables = deliverableList(workspace, loaded.folder, loaded.name)
    return {
      ok: true,
      output: '3D 模型已重建：' + toRel(workspace, threeDir) + '\n· 三角网格：' + box.mesh.vertexCount + ' 顶点 / ' + box.mesh.triangleCount + ' 三角面\n· 折合包围盒：' + box.mesh.bbox.min.map((value) => formatNumber(value, 1)).join(' / ') + ' → ' + box.mesh.bbox.max.map((value) => formatNumber(value, 1)).join(' / ') + ' mm\n· 格式：' + formats.join('、').toUpperCase() + '；不含 STEP/B-Rep 与装配约束。',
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
  if (!index) throw new Error('未知章节：' + section + '；可用：overview/styles/materials/imposition/printing/outputs/workflow/boundaries')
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
    lines.push('- 盒型：' + catalog.STYLES.length + ' 种（rte/ste/sleeve/rsc/tray）')
    lines.push('- 结构数据模型：' + catalog.STRUCTURES.length + ' 条（标准/特征参数/尺寸基准）')
    lines.push('- 纸板：' + catalog.BOARDS.length + ' 种（折叠纸盒 9 / 瓦楞 4）')
    lines.push('- 开纸规格：' + catalog.SHEET_PARENTS.length + ' 个全张，含全开/对开/四开')
    lines.push('- 印刷方式：' + Object.keys(catalog.PRINT_METHODS).join('、'))
    lines.push('- 表面整饰：' + catalog.FINISHINGS.length + ' 种')
    lines.push('- 地区费率：' + catalog.listRegions().map((item) => item.id).join('、'))
    lines.push('', '按类别查询：styles / structures / boards / sheets / print-methods / finishings / regions；可加 family 与 keyword。')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'structures') {
    const structures = catalog.listStructures().filter(match).slice(0, limit)
    lines.push('# 结构数据模型库', '', '| id | 标准/参考 | 尺寸基准 | 闭合 | 关键参数 | 说明 |', '| --- | --- | --- | --- | --- | --- |')
    for (const structure of structures) {
      const f = structure.features || {}
      const params = [f.glue && '粘口', f.tuck && '插口/插舌', f.dust && '防尘翼', f.major && '摇盖', f.wall && '墙板'].filter(Boolean).join('、')
      lines.push('| ' + structure.id + ' | ' + (structure.standard || '—') + ' | ' + (structure.dimensionBasis || 'outside') + ' | ' + (structure.closure || '—') + ' | ' + params + ' | ' + (structure.reference && structure.reference.note || '') + ' |')
    }
    if (structures.length === 0) lines.push('（无匹配结构）')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'styles') {
    lines.push('# 盒型结构', '', '| id | 名称 | 家族 | 默认尺寸 L×W×D | 默认数量 | 结构 |', '| --- | --- | --- | --- | --- | --- |')
    for (const style of catalog.STYLES.filter(match).slice(0, limit)) {
      const dims = style.defaults
      lines.push('| ' + style.id + ' | ' + style.name + ' | ' + style.family + ' | ' + dims.lengthMm + '×' + dims.widthMm + '×' + dims.depthMm + ' | ' + style.defaultQuantity + ' | ' + style.description + ' |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'boards') {
    const boards = catalog.BOARDS.filter((item) => (!family || item.family === family) && match(item)).slice(0, limit)
    lines.push('# 纸板材料', '', '| id | 名称 | 家族 | 克重 | 厚度 | 参考价 | 印刷方式 |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const board of boards) {
      lines.push('| ' + board.id + ' | ' + board.name + ' | ' + board.family + ' | ' + board.gsm + ' g/m² | ' + board.caliperMm + ' mm | ' + formatMoney(catalog.boardPricePerM2(board)) + '/m² | ' + board.printMethods.join('/') + ' |')
    }
    if (boards.length === 0) lines.push('（无匹配材料）')
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'sheets') {
    const parents = catalog.SHEET_PARENTS.filter((item) => (!family || item.family === family) && match(item)).slice(0, limit)
    lines.push('# 开纸规格', '')
    for (const parent of parents) {
      lines.push('## ' + parent.name + '（' + parent.widthMm + ' × ' + parent.heightMm + ' mm，' + parent.family + '，纹向轴 ' + parent.grainAxis + '）')
      for (const split of parent.splits) {
        lines.push('- ' + split.id + '：' + split.name + ' ' + split.widthMm + ' × ' + split.heightMm + ' mm，' + split.cols + '×' + split.rows + ' 开，' + split.cuts + ' 刀')
      }
      lines.push('')
    }
    return { ok: true, output: lines.join('\n').trim() }
  }
  if (category === 'print-methods') {
    lines.push('# 印刷方式', '')
    for (const method of Object.values(catalog.PRINT_METHODS).filter((item) => (!family || item.family === family) && match(item)).slice(0, limit)) {
      lines.push('## ' + method.name + '（' + method.id + '，' + method.family + '）')
      lines.push('- ' + method.description)
      lines.push('- 最小批量 ' + method.minQuantity + ' 件，最大色数 ' + method.maxColors + '，版费 ' + formatMoney(method.plateCostCny) + '/色，过版纸 ' + method.makeReadySheets + ' 张，速度 ' + method.speedSheetsPerHour + ' 张/小时，损耗 ' + method.spoilagePct + '%')
      lines.push('')
    }
    return { ok: true, output: lines.join('\n').trim() }
  }
  if (category === 'finishings') {
    const finishings = catalog.FINISHINGS.filter((item) => (!family || item.families.includes(family)) && match(item)).slice(0, limit)
    lines.push('# 表面整饰', '', '| id | 名称 | 计价单位 | 单价 | 开机费 | 适用家族 |', '| --- | --- | --- | --- | --- | --- |')
    for (const item of finishings) {
      lines.push('| ' + item.id + ' | ' + item.name + ' | ' + item.unit + ' | ' + formatMoney(item.rateCny) + ' | ' + formatMoney(item.setupCny) + ' | ' + item.families.join('/') + ' |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  if (category === 'regions') {
    lines.push('# 地区费率', '', '| id | 名称 | 印工 | 人工 | 管理费 | 利润 | 税 |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const region of catalog.listRegions().slice(0, limit)) {
      lines.push('| ' + region.id + ' | ' + region.name + ' | ' + formatMoney(region.printHourCny) + '/h | ' + formatMoney(region.laborHourCny) + '/h | ' + region.managementPct + '% | ' + region.profitPct + '% | ' + region.taxPct + '% |')
    }
    return { ok: true, output: lines.join('\n') }
  }
  throw new Error('未知类别：' + category + '；可用 styles/structures/boards/sheets/print-methods/finishings/regions')
}

function svgAnalysisMarkdown(analysis, spec) {
  const lines = [
    '# SVG 刀版工艺预检 · ' + (analysis.filename || spec.name || ''),
    '',
    '- 结论：' + analysis.verdict + '（' + (analysis.verdict === 'ok' ? '可进入下一步' : analysis.verdict === 'conditional' ? '有条件通过，需复核' : '不通过') + '）',
    '- 尺寸：' + analysis.bbox.widthMm + ' × ' + analysis.bbox.heightMm + ' mm；单位：' + analysis.unitText + '；unitScale：' + analysis.units.unitScale + ' mm/单位',
    '- 刀线长度：' + analysis.cutLengthMm + ' mm；压痕长度：' + analysis.creaseLengthMm + ' mm；路径：' + analysis.pathCount + ' 条；孔洞：' + analysis.holes + ' 个',
    '- 材料面积（外轮廓减孔洞）：' + (analysis.materialAreaMm2 / 100).toFixed(1) + ' cm²',
    '- 刀线外轮廓闭合：' + (analysis.outerClosed ? '是' : '否'),
    '',
    '## 图层',
    '',
    '| 类型 | 图层名 | 路径数 | 颜色 |', '| --- | --- | --- | --- |',
    ...analysis.layers.map((layer) => '| ' + layer.kind + ' | ' + String(layer.name || '').replace(/\|/g, '\\|') + ' | ' + layer.pathCount + ' | ' + String(layer.color || '') + ' |'),
    '',
    '## 特殊工艺',
    '',
    ...(analysis.processes.length ? analysis.processes.map((process) => '- ' + process.kind + '：' + process.name + '（' + process.pathCount + ' 条路径）') : ['- 未识别到特殊工艺图层。']),
    '',
    '## 预检发现',
    '',
    ...(analysis.findings.length ? analysis.findings.map((item) => '- [' + item.severity + '] ' + item.title + '：' + item.detail + '；建议：' + item.suggestion) : ['- 未发现规则化问题。']),
    '',
    '## 说明',
    '',
    '- 上传 SVG 只提供 2D 刀版，没有 3D 折叠树；盒高仅用于报价面积估算。',
    '- 工艺分色图按图层名称/颜色识别，正式生产前需印前、结构工程师和刀模厂复核。',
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
    const inputPath = resolveWorkspacePath(workspace, args.path, 'SVG 刀版')
    if (nodePath.extname(inputPath).toLowerCase() !== '.svg') throw new Error('只接受 .svg 刀版文件；PDF/DXF 请先导出 SVG。')
    const stat = fs.statSync(inputPath)
    if (stat.size > 8 * 1024 * 1024) throw new Error('SVG 文件超过 8 MB，请简化图纸后重试。')
    const source = fs.readFileSync(inputPath, 'utf8')
    const parsed = analyzeSvg(source, {
      filename: nodePath.basename(inputPath),
      bleedMm: Number.isFinite(Number(args.bleedMm)) ? Number(args.bleedMm) : 3,
      unitScale: args.unitScale,
    })
    if (!parsed.analysis.outerClosed) {
      return { ok: false, output: '', error: 'SVG 没有闭合刀线外轮廓，无法拼版：' + parsed.analysis.findings.filter((item) => item.severity === 'high').map((item) => item.title).join('；'), durationMs: nowMs() - started }
    }
    const scheme = buildSvgScheme({ importResult: parsed, args, settings, catalog })
    const spec = scheme.spec
    const box = scheme.box
    const warnings = [...scheme.warnings]
    const name = safeName(args.name || nodePath.basename(inputPath, '.svg'), 'svg-dieline')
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
    for (const process of processFiles) {
      const processStem = safeName(String(process.id || 'process').replace(/^process-/, ''), process.kind)
      writeTextFile(nodePath.join(drawingsDir, 'process-' + processStem + '.svg'), process.svg)
      writeTextFile(nodePath.join(drawingsDir, 'process-' + processStem + '.dxf'), process.dxf)
    }
    const analysisDir = nodePath.join(folder, 'analysis')
    mkdirp(analysisDir)
    writeJsonFile(nodePath.join(analysisDir, 'svg-analysis.json'), { schema: 'planb-pack/svg-analysis/v1', ...parsed.analysis })
    writeTextFile(nodePath.join(analysisDir, 'svg-analysis.md'), svgAnalysisMarkdown(parsed.analysis, spec))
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
    let sceneText = JSON.stringify(scene, null, 2) + '\n'
    if (Buffer.byteLength(sceneText, 'utf8') > MAX_PREVIEW_BYTES) throw new Error('SVG 方案的 .pack 超过 2 MB 预览上限，请减少工艺图层或路径数量。')
    writeTextFile(sceneFile, sceneText)
    const report = buildReport({ scene })
    writeTextFile(nodePath.join(folder, 'scheme.md'), report.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), report.html || '')
    writeTextFile(nodePath.join(folder, 'quote.md'), report.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'bom.csv'), (report.csv && report.csv.bom) || '')
    writeTextFile(nodePath.join(folder, 'process.csv'), (report.csv && report.csv.process) || '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (report.csv && report.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'input', 'spec.json'), JSON.stringify({ spec, warnings }, null, 2) + '\n')
    scene.artifacts = artifactsOf(workspace, folder, name)
    writeTextFile(sceneFile, JSON.stringify(scene, null, 2) + '\n')
    const finalReport = buildReport({ scene })
    writeTextFile(nodePath.join(folder, 'scheme.md'), finalReport.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), finalReport.html || '')
    writeTextFile(nodePath.join(folder, 'quote.md'), finalReport.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'bom.csv'), (finalReport.csv && finalReport.csv.bom) || '')
    writeTextFile(nodePath.join(folder, 'process.csv'), (finalReport.csv && finalReport.csv.process) || '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (finalReport.csv && finalReport.csv.quote) || '')
    writeJsonFile(nodePath.join(folder, 'report.json'), {
      schema: REPORT_SCHEMA, version: PLUGIN_VERSION, name, generatedAt: scene.generatedAt,
      sourceSvg: scene.sourceSvg, svgAnalysis: parsed.analysis,
      spec, summary: scene.summary, imposition: scene.imposition, printing: scene.printing,
      bom: scene.bom, process: scene.process, cost: scene.cost, risks: scene.risks,
      assumptions: scene.assumptions, warnings: scene.warnings, boundaries: scene.boundaries,
      artifacts: scene.artifacts, exportGuide: scene.exportGuide,
    })
    const findings = parsed.analysis.findings || []
    const high = findings.filter((item) => item.severity === 'high')
    const medium = findings.filter((item) => item.severity === 'medium')
    const deliverables = deliverableList(workspace, folder, name)
    const lines = [
      'SVG 刀版已导入：' + toRel(workspace, inputPath),
      '· 尺寸：' + parsed.analysis.bbox.widthMm + ' × ' + parsed.analysis.bbox.heightMm + ' mm；单位 ' + parsed.analysis.unitText + '；结论 ' + parsed.analysis.verdict,
      '· 路径：刀线 ' + parsed.analysis.layers.filter((layer) => layer.kind === 'cut').reduce((sum, layer) => sum + layer.pathCount, 0) + ' / 压痕 ' + parsed.analysis.layers.filter((layer) => layer.kind === 'crease').reduce((sum, layer) => sum + layer.pathCount, 0) + '；特殊工艺 ' + parsed.analysis.processes.length + ' 层',
      '· 拼版：' + imposition.layoutLabel + ' · ' + imposition.ups + ' ups · 利用率 ' + formatNumber(imposition.utilizationPct) + '% · 纹向 ' + (imposition.grainOk ? '满足' : '不满足'),
      '· 预检：高 ' + high.length + ' / 中 ' + medium.length + ' 项；' + (high.length ? '需修复后再生产' : '可进入打样复核'),
      '· 工艺图：' + processFiles.map((process) => process.label).join('、') || '无',
    ]
    for (const warning of warnings.slice(0, 4)) lines.push('· 警告：' + warning)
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
