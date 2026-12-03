/**
 * CNC 编程与报告插件宿主半部。
 *
 * 4 个工具：catalog（品牌/模板/产物）、generate（图纸/模板 → 程序 + 仿真 + 报告）、
 * report（已有程序 → 仿真 + 对比报告）、inspect（程序静态检查）。
 * 所有产物写进当前会话工作区的 cnc/<name>/，.cnc 是作业 JSON，供右侧报告预览。
 */
import fs from 'node:fs'
import path from 'node:path'
import { BRANDS, getBrand, listBrands, listTemplates, normalizeBrandSelection } from './catalog.js'
import { encodePlanForJob } from './plan.js'
import { inspectDrawing } from './drawing.js'
import { buildCamPlan, targetFromDrawing, planFromStl } from './cam.js'
import { isSheetDrawing, prepareSheetDrawing } from './cad_input.js'
import { simulatePlan } from './simulate.js'
import { buildTargetGrid, buildCompareField, compareTarget } from './compare.js'
import { buildPreviewResult } from './mesh/index.js'
import { postProcess, inspectPosted } from './posts.js'
import { buildReport } from './report.js'
import { parseIsoProgram, inspectIsoProgram } from './iso.js'
import { classifyProcess } from './classify.js'
import { createTurningStock, turnOuterDiameter, turnGroove, turnFacing, turningStats, turningProfileToMesh, turningStockFromOutline } from './turning.js'
import { applyLiveTooling } from './turnMill.js'

const POINT_SCALE = 50
const JOB_SCHEMA = 'cnc-report/3'
const LIMITS = [
  '只支持三轴钻削与铣削；四/五轴、车/磨/镗/热切割不在本插件范围内。',
  '几何对比基于 Z 向高度场：倒扣、深槽侧壁、内部空腔与零件底部不参与比较。',
  '后处理为示例方言生成器，未经机床厂认证或实机验证；程序下发前必须按具体机床版本核对。',
  '转速/进给/刀具参数是铝合金演示值，实机必须按材料、刀具与机床重新校核。',
  '不模拟刀具让刀、热变形、残余应力与表面粗糙度；报告是几何对比，不是三坐标测量结果。',
  '空切率、材料去除体积为高度场估算值，分辨率有限，不能当作加工效率或负载结论。',
]

function loggerOf(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function safeName(input, fallback) {
  const value = String(input || fallback || 'cnc-part').trim().replace(/[^\w\u4e00-\u9fa5.-]+/g, '-').replace(/^[._-]+/, '').slice(0, 64)
  return value || 'cnc-part'
}

function resolveWorkspace(runCtx, config) {
  const fromContext = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (fromContext) return fromContext
  if (config && typeof config.workspacePath === 'string') return config.workspacePath
  return ''
}

function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function relativePath(workspace, file) {
  return path.relative(workspace, file).split(path.sep).join('/')
}

function deliverable(file, kind, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'cnc-' + Math.random().toString(36).slice(2, 10),
      name: path.basename(file),
      path: file,
      kind,
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function inputPath(workspace, value, label) {
  if (!workspace) throw new Error('缺少会话工作区，无法读取' + label + '。')
  const raw = String(value || '').trim()
  if (!raw) throw new Error('缺少' + label + '路径。')
  const target = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(workspace, raw)
  if (!isInside(workspace, target)) throw new Error(label + '路径越出当前工作区，已拒绝读取。')
  return target
}

function rejectReportFileAsProgram(programPath) {
  if (path.extname(programPath).toLowerCase() === '.cnc') {
    throw new Error('.cnc 是 CNC 加工报告作业 JSON，不是 G 代码程序；导入已有程序请使用 .nc/.gcode/.ngc/.mpf，或直接在右侧预览打开 .cnc 报告。')
  }
}

function readInput(target, label) {
  let stat
  try {
    stat = fs.statSync(target)
  } catch {
    throw new Error(label + '不存在：' + target)
  }
  if (!stat.isFile()) throw new Error(label + '不是文件：' + target)
  if (stat.size > 8 * 1024 * 1024) throw new Error(label + '超过 8 MB，无法处理。')
  return fs.readFileSync(target, 'utf8')
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text, 'utf8')
}

function formatNumber(value, digits = 2) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(digits).replace(/\.?0+$/, '') || '0'
}

function stockLabel(stock) {
  return stock.x + ' × ' + stock.y + ' × ' + stock.z + ' mm · ' + stock.material
}

function encodeLoop(points) {
  const buffer = Buffer.alloc(points.length * 4)
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(point.x * POINT_SCALE))), index * 4)
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(point.y * POINT_SCALE))), index * 4 + 2)
  }
  return { scale: POINT_SCALE, count: points.length, data: buffer.toString('base64') }
}

function encodeTarget(target) {
  if (!target) return null
  if (target.kind === '2d') {
    return {
      kind: '2d',
      thickness: target.thickness,
      faceDepth: target.faceDepth,
      outerLoops: target.outerLoops.map(encodeLoop),
      innerLoops: (target.innerLoops || []).map(encodeLoop),
      pockets: (target.pockets || []).map((pocket) => ({ loop: encodeLoop(pocket.loop), bottomZ: pocket.bottomZ })),
      holes: (target.holes || []).map((hole) => ({ id: hole.id, x: hole.x, y: hole.y, r: hole.r, depth: hole.depth, through: hole.through !== false })),
      notes: target.notes || [],
    }
  }
  return { kind: '3d', grid: target.grid, notes: target.notes || [] }
}

function inspectionOf(parsedDiagnostics, postedInspection, simulation) {
  const items = []
  const push = (severity, code, message, line) => items.push({ severity, code, message, line: Math.max(0, Number(line) || 0) })
  for (const diagnostic of parsedDiagnostics || []) push(diagnostic.severity, diagnostic.code, diagnostic.message, diagnostic.line)
  for (const error of (postedInspection && postedInspection.errors) || []) push('error', 'post-structure', error)
  for (const warning of (postedInspection && postedInspection.warnings) || []) push('warning', 'post-structure', warning)
  const seen = new Set(items.map((item) => item.severity + '|' + item.code + '|' + item.message))
  for (const diagnostic of (simulation && simulation.diagnostics) || []) {
    const key = diagnostic.severity + '|' + diagnostic.code + '|' + diagnostic.message
    if (seen.has(key)) continue
    seen.add(key)
    push(diagnostic.severity, diagnostic.code, diagnostic.message)
  }
  const errors = items.filter((item) => item.severity === 'error').length
  const warnings = items.filter((item) => item.severity === 'warning').length
  return { errors, warnings, items: items.slice(0, 80) }
}

function artifactPaths() {
  return {
    report: 'report.md',
    html: 'report.html',
    toolpathSvg: 'artifacts/toolpath.svg',
    result3d: 'artifacts/result-3d.png',
    compareSvg: 'artifacts/compare-2d.svg',
    sectionSvg: 'artifacts/section.svg',
    stl: 'artifacts/result.stl',
    toolpathCsv: 'artifacts/toolpath.csv',
    holesCsv: 'artifacts/holes.csv',
    reportJson: 'artifacts/report.json',
  }
}

function outputSummary(options) {
  const { name, source, stock, plan, simulation, compare, programs, primary, brand, inspection, artifacts, jobRelative } = options
  const prefix = 'cnc/' + name + '/'
  const lines = []
  const verdict = compare && compare.available ? compare.verdictLabel : '无图纸基准，仅刀路与成型检查'
  lines.push('CNC 加工报告已生成：' + name)
  lines.push('· 结论：' + verdict)
  if (source.kind === 'drawing') lines.push('· 图纸：' + source.drawing + '（' + (source.format || '').toUpperCase() + ' · ' + (source.kind === 'drawing' && source.detail ? source.detail : '') + '）')
  else if (source.kind === 'template') lines.push('· 模板：' + source.template + '（' + source.label + '）')
  else lines.push('· 程序：' + source.program)
  lines.push('· 毛坯：' + stockLabel(stock) + ' · 基准面 Z=' + formatNumber(-plan.faceDepth) + ' mm')
  lines.push('· 品牌后处理：' + brand.label + (programs.length > 1 ? ' 等 ' + programs.length + ' 个品牌' : ''))
  lines.push('· 工序：' + plan.operations.length + ' 道 / 刀具：' + plan.tools.length + ' 把 / 程序行：' + primary.lines)
  lines.push('· 仿真：去除 ' + formatNumber(simulation.stats.removedVolume / 1000, 2) + ' cm³（' + formatNumber(simulation.stats.removalPercent, 1) + '%），切削 ' + formatNumber(simulation.stats.cuttingMm, 0) + ' mm，预计 ' + Math.max(1, Math.round(simulation.stats.estimatedSeconds / 60)) + ' 分钟')
  if (compare && compare.available) {
    lines.push('· 与图纸对比：残料 ' + formatNumber(compare.summary.residualVolume / 1000, 3) + ' cm³ / 过切 ' + formatNumber(compare.summary.overcutVolume / 1000, 3) + ' cm³ / 最大偏差 ' + formatNumber(Math.max(compare.summary.maxResidual, compare.summary.maxOvercut), 3) + ' mm / 超差面积 ' + formatNumber(compare.summary.outOfTolerancePercent, 2) + '%')
    if ((compare.holes || []).length) {
      const bad = compare.holes.filter((hole) => hole.status !== 'ok')
      lines.push('· 孔位：' + compare.holes.length + ' 个，' + (bad.length ? bad.length + ' 个超差' : '全部在容差内'))
    }
  }
  lines.push('· 检查：' + inspection.errors + ' 错误 / ' + inspection.warnings + ' 警告')
  lines.push('')
  lines.push('报告与产物：')
  lines.push('· 交互报告：' + jobRelative + '（右侧预览打开：3D 成型、刀路、2D 对比、孔位与检查）')
  lines.push('· 文字报告：' + prefix + artifacts.report + ' / ' + prefix + artifacts.html)
  lines.push('· 3D 模型：' + prefix + artifacts.stl + ' / 2D 对比：' + prefix + artifacts.compareSvg)
  for (const program of programs.slice(0, 6)) lines.push('· 程序：' + prefix + program.file + '（' + program.label + '）')
  if (programs.length > 6) lines.push('· 其余 ' + (programs.length - 6) + ' 个品牌程序在 ' + prefix + 'programs/ 目录')
  if (inspection.errors || inspection.warnings) {
    lines.push('')
    lines.push('检查摘要（前 5 条）：')
    for (const item of inspection.items.filter((entry) => entry.severity !== 'info').slice(0, 5)) {
      lines.push('· [' + (item.severity === 'error' ? '错误' : '警告') + '] ' + item.message)
    }
  }
  lines.push('')
  lines.push('边界：三轴钻铣 + Z 向高度场对比；后处理与切削参数为示例，实机加工前必须按机床与刀具重新校核。')
  return lines.join('\n')
}

function normalizeGenerateOptions(args) {
  const stockInput = args.stock && typeof args.stock === 'object' ? args.stock : {}
  const thickness = args.thickness !== undefined ? Number(args.thickness) : stockInput.z !== undefined ? Number(stockInput.z) : undefined
  return {
    name: args.name ? safeName(args.name) : '',
    material: args.material ? String(args.material) : '',
    thickness: thickness !== undefined && Number.isFinite(thickness) ? thickness : undefined,
    margin: args.margin !== undefined ? Number(args.margin) : undefined,
    faceDepth: args.faceDepth !== undefined ? Number(args.faceDepth) : undefined,
    toolDiameter: args.toolDiameter !== undefined ? Number(args.toolDiameter) : undefined,
    stepdown: args.stepdown !== undefined ? Number(args.stepdown) : undefined,
    resolution: args.resolution !== undefined ? Number(args.resolution) : undefined,
    finishStepover: args.finishStepover !== undefined ? Number(args.finishStepover) : undefined,
    multipleParts: args.multipleParts === true,
    process: args.process ? String(args.process) : '',
    length: args.length !== undefined ? Number(args.length) : undefined,
    diameter: args.diameter !== undefined ? Number(args.diameter) : undefined,
    liveTooling: Array.isArray(args.liveTooling) ? args.liveTooling.filter((item) => item && typeof item === 'object') : undefined,
    stock: stockInput,
  }
}

/**
 * 回转体车削仿真：从图纸外轮廓推断棒料，按简化车序（外圆+退刀槽+切断）
 * 生成轴对称轮廓，扫掠成回转体网格。结果是真实回转体，不是 Z-map。
 * 车序目前按外轮廓的直径分段推断，写死几何会失真，因此只保留通用外圆/槽/切断。
 */
function buildTurningJob(drawing, options) {
  // 取最大外轮廓作为回转体母线（图纸主视图的长条形轮廓）
  const outerLoops = drawing && Array.isArray(drawing.outerLoops) ? drawing.outerLoops : []
  const outline = outerLoops.reduce((best, loop) => {
    if (!loop || !Array.isArray(loop.points) || loop.points.length < 2) return best
    if (!best) return loop
    return loop.points.length > best.points.length ? loop : best
  }, null)
  const stock = turningStockFromOutline(outline, { material: options.material || '工件' })
  if (!stock) return null
  const length = stock.length
  const baseRadius = stock.radius
  // 通用车序：去端面 → 按外轮廓半径分布车外圆 → 末尾切断。
  // 不做针对特定产品的台阶推断；半径取外轮廓短边一半（即图纸名义直径）。
  turnFacing(stock, Math.min(0.5, length * 0.01), true)
  // 若外轮廓短边有尺寸变化（台阶轴），按轮廓 r(z) 分布逼近；这里保守取名义直径
  turnOuterDiameter(stock, length * 0.02, length * 0.98, baseRadius * 0.98)
  turnFacing(stock, length * 0.99, false)
  const stats = turningStats(stock)
  const mesh = turningProfileToMesh(stock, { segments: 48, stride: Math.max(1, Math.round(stock.cols / 800)) })
  return { stock, stats, mesh }
}

function encodeTurningMesh(mesh) {
  return {
    segments: mesh.segments,
    positions: Buffer.from(mesh.positions.buffer, mesh.positions.byteOffset, mesh.positions.byteLength).toString('base64'),
    normals: Buffer.from(mesh.normals.buffer, mesh.normals.byteOffset, mesh.normals.byteLength).toString('base64'),
    indices: Buffer.from(mesh.indices.buffer, mesh.indices.byteOffset, mesh.indices.byteLength).toString('base64'),
    indexType: mesh.indices instanceof Uint32Array ? 'u32' : 'u16',
    vertexCount: mesh.positions.length / 3,
    triangleCount: mesh.indices.length / 3,
  }
}

/** 车削程序（ISO 车床方言示意）：G50 限速 + G99 每转进给，仅示例，未经实机验证。 */
function buildTurningProgram(name, stock, stats) {
  const r = stock.radius
  const l = stock.length
  return [
    '%',
    'O' + String(Math.abs(hashString(name)) % 9000 + 1000) + ' (' + name + ' TURNING)',
    '(STOCK OD ' + formatNumber(r * 2, 1) + ' x L' + formatNumber(l, 1) + ' mm, ' + stock.material + ')',
    '(RESULT MAX OD ' + formatNumber(stats.maxRadius * 2, 2) + ', LENGTH ' + formatNumber(stats.maxZ - stats.minZ, 1) + ')',
    'G21 G18 G40 G80',
    'G50 S3000',
    'T0101 (OD ROUGH)',
    'G96 S180 M03',
    'G99 G00 X' + formatNumber(r * 2 + 2, 2) + ' Z' + formatNumber(l, 2) + ' M08',
    'G01 X' + formatNumber(stats.maxRadius * 2, 2) + ' F0.2',
    'G01 Z0 F0.15',
    'G00 X' + formatNumber(r * 2 + 2, 2),
    'G28 U0 W0',
    'M09',
    'M30',
    '%',
    '',
  ].join('\n')
}

function hashString(text) {
  let hash = 0
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) | 0
  return hash
}

function buildTurningReport(name, source, stock, stats, classification, warnings) {
  return [
    '# CNC 车削加工报告：' + name,
    '',
    '- 图纸：' + (source.drawing || name) + '（' + (source.format || '').toUpperCase() + '）',
    '- 工艺：回转体车削（' + classification.reason + '）',
    '- 毛坯：Ø' + formatNumber(stock.radius * 2, 1) + ' × ' + formatNumber(stock.length, 1) + ' mm · ' + stock.material,
    '- 成型：最大外圆 Ø' + formatNumber(stats.maxRadius * 2, 2) + ' mm · 有效长度 ' + formatNumber(stats.maxZ - stats.minZ, 1) + ' mm',
    '- 去除：' + formatNumber(stats.removedVolume / 1000, 2) + ' cm³ / 毛坯 ' + formatNumber(stats.stockVolume / 1000, 1) + ' cm³（' + formatNumber((stats.removedVolume / Math.max(1, stats.stockVolume)) * 100, 1) + '%）',
    '',
    '## 说明与边界',
    ...warnings.map((w) => '- ' + w),
    '- 车削只表达轴对称外圆/端面/切槽；键槽、扁位、螺纹等非轴对称特征不在成型内。',
    '- 车削程序为 ISO 方言示意，未经机床厂认证，实机前必须校核转速/进给/刀具。',
    '',
  ].join('\n')
}

async function generateJob(args, runCtx, config) {
  const started = Date.now()
  const workspace = resolveWorkspace(runCtx, config)
  const permission = runCtx && runCtx.permission ? runCtx.permission : 'workspace-write'
  if (!workspace) return { ok: false, output: '', error: '缺少会话工作区，无法写入 CNC 报告。', durationMs: Date.now() - started }
  if (permission === 'readonly') return { ok: false, output: '', error: '当前为只读权限，无法写入 CNC 报告。', durationMs: Date.now() - started }
  try {
    const options = normalizeGenerateOptions(args || {})
    let rawDrawingPath = ''
    let drawingPath = ''
    let drawing = null
    let sheet = null
    let sourceKind = 'template'
    let templateId = ''
    if (args.drawing) {
      rawDrawingPath = inputPath(workspace, args.drawing, '图纸')
      sourceKind = 'drawing'
    } else {
      templateId = String(args.template || 'mounting-plate')
      sourceKind = 'template'
      if (!listTemplates().some((template) => template.id === templateId)) {
        return { ok: false, output: '', error: '未知模板：' + templateId + '。可用模板：' + listTemplates().map((item) => item.id).join('、'), durationMs: Date.now() - started }
      }
    }
    const fallbackName = rawDrawingPath ? path.basename(rawDrawingPath, path.extname(rawDrawingPath)) : templateId
    const name = options.name || safeName(fallbackName, 'cnc-part')
    const folder = path.join(workspace, 'cnc', name)
    if (!isInside(workspace, folder)) return { ok: false, output: '', error: '输出目录越出工作区，已拒绝写入。', durationMs: Date.now() - started }
    const jobPath = path.join(folder, name + '.cnc')
    const overwrite = args.overwrite === true
    if (!overwrite && (fs.existsSync(jobPath) || fs.existsSync(path.join(folder, 'report.md')))) {
      return { ok: false, output: '', error: '同名 CNC 报告已存在：' + relativePath(workspace, folder) + '。需要覆盖时传 overwrite: true，或换一个 name。', durationMs: Date.now() - started }
    }
    const sheetWarnings = []
    if (rawDrawingPath) {
      const rawExtension = path.extname(rawDrawingPath).toLowerCase()
      if ((rawExtension === '.pdf' || rawExtension === '.dwg')
        && !(Number(args.thickness) > 0)
        && !(args.stock && Number(args.stock.z) > 0)) {
        return { ok: false, output: '', error: 'PDF/DWG 只提取一张主视图，板厚/轴向高度必须显式传 thickness（按剖视图或技术条件，例如 5.2 mm）；不能静默按默认厚度拉伸。', durationMs: Date.now() - started }
      }
      if (isSheetDrawing(rawDrawingPath)) {
        try {
          const prepared = await prepareSheetDrawing({ sourcePath: rawDrawingPath, folder, pythonPath: config && config.pythonPath })
          drawingPath = prepared.dxfPath
          sheet = prepared.sheet
          for (const message of prepared.warnings || []) sheetWarnings.push(message)
        } catch (error) {
          // DWG/PDF 提取失败时，显式要求车削通道可以直接凭棒料参数继续，
          // 不再依赖图纸几何；提取失败原因保留在告警里。
          const wantTurningFallback = options.process === 'turning'
            || /轴|棒|棍|销|车削|shaft|rod|turning/i.test(String(rawDrawingPath))
          const stock = args.stock && typeof args.stock === 'object' ? args.stock : null
          const length = Number(options.length) || Number(stock && stock.length) || Number(stock && stock.z) || 0
          const diameter = Number(options.diameter) || Number(stock && stock.diameter) || Number(stock && stock.x) || 0
          if (wantTurningFallback && length > 0 && diameter > 0) {
            sheetWarnings.push('图纸解析失败（' + (error && error.message ? error.message : String(error)) + '），已按显式棒料参数继续车削通道。')
            drawing = {
              kind: '2d',
              extension: path.extname(rawDrawingPath),
              units: 'mm',
              outerLoops: [{ points: [{ x: 0, y: 0 }, { x: length, y: 0 }, { x: length, y: diameter }, { x: 0, y: diameter }] }],
              holes: [],
              warnings: sheetWarnings.slice(),
            }
          } else {
            throw error
          }
        }
      } else {
        drawingPath = rawDrawingPath
      }
      if (!drawing) drawing = await inspectDrawing(drawingPath)
    }
    const brands = normalizeBrandSelection(args.brand || (config && config.defaultBrand) || 'fanuc')
    if (!brands.length) return { ok: false, output: '', error: '至少需要一个品牌后处理。可用品牌：' + BRANDS.map((brand) => brand.id).join('、'), durationMs: Date.now() - started }

    // 工艺识别：回转体（轴/棒类）走车削通道，棱柱件走三轴铣削。
    const classification = drawing && drawing.kind === '2d'
      ? classifyProcess(drawing, { fileName: rawDrawingPath })
      : { process: 'milling', confidence: 0, reason: '非 2D 图纸输入', turningHint: null }
    const wantTurning = options.process === 'turning' || (!options.process && classification.process === 'turning')
    if (wantTurning && drawing && drawing.kind === '2d') {
      const turning = buildTurningJob(drawing, options)
      if (turning) {
        const { stock: tStock, stats: tStats, mesh: tMesh } = turning
        // 车铣复合：车削回转体生成后，按入参在 mesh 上追加扁方/键槽
        const liveToolingSpecs = Array.isArray(options.liveTooling) ? options.liveTooling : []
        const liveToolingApplied = applyLiveTooling(tMesh, liveToolingSpecs)
        const folderT = path.join(workspace, 'cnc', name)
        fs.mkdirSync(path.join(folderT, 'artifacts'), { recursive: true })
        const brand = getBrand(brands[0].id)
        const programText = buildTurningProgram(name, tStock, tStats)
        const programFile = 'programs/' + name + '.turning.' + brand.extension
        writeText(path.join(folderT, programFile), programText)
        const source = sheet
          ? { kind: 'drawing', drawing: path.basename(rawDrawingPath), format: sheet.format, units: 'mm', detail: '回转体车削 · ' + classification.reason, sheet }
          : { kind: 'drawing', drawing: path.basename(drawingPath || rawDrawingPath), format: String(drawing.extension || path.extname(rawDrawingPath)).replace('.', ''), units: 'mm', detail: '回转体车削 · ' + classification.reason }
        const warnings = [
          '工艺识别为回转体（' + classification.reason + '），已按车削通道仿真：结果为绕轴回转体，非三轴 Z-map。',
          '车削只表达轴对称外圆/端面/切槽；键槽、扁位等非轴对称特征不在本次成型内，报告如实标注。',
        ]
        if (liveToolingApplied.length) {
          // 有车铣特征时改写第二条警告，逐特征列作用范围
          warnings[1] = '车铣复合特征已应用 ' + liveToolingApplied.length + ' 项：' + liveToolingApplied.map((item) => {
            if (item.kind === 'flat') return '扁方 z∈[' + formatNumber(item.z0, 1) + ',' + formatNumber(item.z1, 1) + '] 至 y=' + formatNumber(item.planeOffset, 2)
            if (item.kind === 'keyway') return '键槽 z∈[' + formatNumber(item.z0, 1) + ',' + formatNumber(item.z1, 1) + '] 宽 ' + formatNumber(item.width, 1) + ' 深 ' + formatNumber(item.depth, 2)
            return item.kind
          }).join('；')
        }
        if (sheetWarnings.length) for (const m of sheetWarnings) if (!warnings.includes(m)) warnings.push(m)
        const artifacts = artifactPaths()
        const job = {
          schema: JOB_SCHEMA,
          version: 3,
          name,
          generatedAt: new Date().toISOString(),
          source,
          brand,
          brands: [{ id: brand.id, brand: brand.id, label: brand.label, file: programFile, lines: programText.split('\n').length, family: brand.family }],
          axes: 2,
          process: 'turning',
          classification,
          stock: { x: tStock.radius * 2, y: tStock.radius * 2, z: tStock.length, material: tStock.material, topZ: tStock.length, bottomZ: 0, turning: { radius: tStock.radius, length: tStock.length } },
          target: null,
          result: {
            kind: 'turning',
            turning: encodeTurningMesh(tMesh),
            removedVolume: tStats.removedVolume,
            remainingVolume: tStats.stockVolume - tStats.removedVolume,
            stockVolume: tStats.stockVolume,
          },
          compare: { available: false, mode: 'none', tolerance: 0, verdict: 'no-reference', verdictLabel: '车削回转体', summary: null, holes: [], profiles: [], notes: ['车削回转体不做 Z 向高度场对比；成型以回转体网格呈现。'] },
          plan: { operations: [], moves: [], tools: [] },
          program: { brand: brand.id, label: brand.label, file: programFile, text: programText },
          inspection: { errors: 0, warnings: warnings.length, items: warnings.map((m) => ({ severity: 'warning', code: 'turning-note', message: m, line: 0 })) },
          artifacts,
          warnings,
          limits: LIMITS,
        }
        writeText(path.join(folderT, name + '.cnc'), JSON.stringify(job))
        const reportMd = buildTurningReport(name, source, tStock, tStats, classification, warnings)
        writeText(path.join(folderT, 'report.md'), reportMd)
        const jobRelative = relativePath(workspace, path.join(folderT, name + '.cnc'))
        const deliverables = [
          deliverable(path.join(folderT, name + '.cnc'), 'other', 'CNC 车削加工报告（右侧预览：回转体 3D 成型）'),
          deliverable(path.join(folderT, 'report.md'), 'other', 'CNC 车削报告（Markdown）'),
          deliverable(path.join(folderT, programFile), 'other', '车削程序（' + brand.label + '）'),
        ].filter(Boolean)
        loggerOf(runCtx || {}).info('CNC 车削报告已生成：' + jobRelative)
        const output = [
          'CNC 车削报告已生成：' + name,
          '· 工艺：回转体车削（' + classification.reason + '）',
          '· 毛坯：Ø' + formatNumber(tStock.radius * 2, 1) + ' × ' + formatNumber(tStock.length, 1) + ' mm · ' + tStock.material,
          '· 成型：最大外圆 Ø' + formatNumber(tStats.maxRadius * 2, 2) + ' · 有效长度 ' + formatNumber(tStats.maxZ - tStats.minZ, 1) + ' mm',
          '· 去除：' + formatNumber(tStats.removedVolume / 1000, 2) + ' cm³ / 毛坯 ' + formatNumber(tStats.stockVolume / 1000, 1) + ' cm³',
          '· 网格：' + tMesh.positions.length / 3 + ' 顶点 / ' + tMesh.indices.length / 3 + ' 三角面',
          '',
          '报告与产物：',
          '· 交互报告：' + jobRelative + '（右侧预览打开回转体 3D 成型）',
          '· 文字报告：cnc/' + name + '/report.md',
          '· 车削程序：cnc/' + name + '/' + programFile,
          '',
          '边界：车削只表达轴对称特征；键槽/扁位等非轴对称特征不体现。' + (sheet ? ' 图纸为 PDF/DWG 主视图提取。' : ''),
        ].join('\n')
        return { ok: true, output, durationMs: Date.now() - started, deliverables, deliverable: deliverables[0] }
      }
    }

    const built = buildCamPlan(drawing ? { drawing } : { template: templateId }, options)
    const plan = built.plan
    const stock = built.stock
    const target = built.target
    // 后处理：每个品牌输出一份程序。
    const programs = []
    for (const brand of brands) {
      const posted = postProcess(plan, { brand: brand.id, name, stock, faceDepth: plan.faceDepth })
      const file = 'programs/' + name + '.' + brand.id + '.' + brand.extension
      programs.push({
        id: brand.id,
        label: brand.label,
        family: brand.family,
        extension: brand.extension,
        file,
        text: posted.text,
        lines: posted.text.split('\n').length,
        warnings: posted.warnings || [],
      })
    }
    const primary = programs[0]
    const brand = getBrand(primary.id)
    const simulation = simulatePlan(plan, {})
    let targetGrid = null
    let compareField = null
    let compare
    if (target) {
      targetGrid = buildTargetGrid(target, stock, { cellSize: (simulation.cellSize.x + simulation.cellSize.y) / 2 })
      compareField = buildCompareField({ target, targetGrid, resultGrid: simulation.grid, stock })
      compare = compareTarget({
        target,
        targetGrid,
        resultGrid: simulation.grid,
        stock,
        tolerance: args.tolerance !== undefined ? Number(args.tolerance) : (config && config.tolerance) || 0.3,
        plan,
      })
    } else {
      compare = { available: false, mode: 'none', tolerance: 0, verdict: 'no-reference', verdictLabel: '无图纸基准', summary: null, holes: [], profiles: [], notes: ['没有图纸基准，仅输出刀路、成型结果与程序检查。'] }
    }
    const preview = buildPreviewResult({
      target,
      stock,
      grid: simulation.grid,
      mask: compareField ? compareField.mask : null,
      diff: compareField ? compareField.diff : null,
      diffBoundary: compareField ? compareField.boundary : null,
      timeGrid: simulation.timeGrid,
      // 场里的进度按刀路累计长度归一化，播放位置（同样按长度推进）才能和去料严格对齐。
      durationSec: simulation.pathLength || simulation.durationSec,
      faceDepth: plan.faceDepth,
    })
    const postedInspection = inspectPosted(primary.text, primary.id)
    const inspection = inspectionOf([], postedInspection, simulation)
    const source = sourceKind === 'drawing'
        ? (sheet
            ? { kind: 'drawing', drawing: path.basename(rawDrawingPath), format: sheet.format, units: 'mm', detail: '2D 主视图提取 · ' + sheet.widthMm + ' × ' + sheet.heightMm + ' mm · ' + sheet.outerPoints + ' 点 / ' + sheet.holes.length + ' 通孔', sheet }
            : { kind: 'drawing', drawing: path.basename(drawingPath), format: drawing.extension.replace('.', ''), units: drawing.kind === '2d' ? drawing.units : 'mm', detail: drawing.kind === '2d' ? (drawing.counts.outer + ' 外轮廓 / ' + drawing.counts.inner + ' 内轮廓 / ' + drawing.counts.holes + ' 孔') : (drawing.counts.triangles + ' 三角面') })
        : { kind: 'template', template: templateId, label: (listTemplates().find((item) => item.id === templateId) || {}).label || templateId }
    const warnings = []
    if (sheet) {
      for (const message of sheetWarnings) if (!warnings.includes(message)) warnings.push(message)
      warnings.push('PDF/DWG 按 2D 主视图生成 2.5D 程序：只包含外轮廓与通孔；凸台、台阶、倒角、盲孔深度未进入本程序，下机前请按图纸复核。')
      warnings.push('2D 视图不含板厚：本次按 thickness = ' + stock.z + ' mm 计算；请按图纸/技术条件确认。')
    }
    for (const message of built.warnings || []) if (!warnings.includes(message)) warnings.push(message)
    for (const message of plan.warnings || []) if (!warnings.includes(message)) warnings.push(message)
    for (const message of primary.warnings || []) if (!warnings.includes(message)) warnings.push(message)
    if (target && target.kind === '3d') warnings.push('三维目标按顶面高度场比较，不覆盖倒扣与侧壁。')
    const report = buildReport({
      name,
      generatedAt: new Date().toISOString(),
      source,
      brand,
      brands: programs.map((program) => ({ id: program.id, brand: program.id, label: program.label, file: program.file, lines: program.lines })),
      stock,
      setup: plan.setup,
      plan,
      target,
      simulation,
      compare,
      inspection,
      programs: programs.map((program) => ({ id: program.id, brand: program.id, label: program.label, file: program.file, lines: program.lines, text: program.text })),
      warnings,
      limits: LIMITS,
    })
    const artifacts = artifactPaths()
    fs.mkdirSync(path.join(folder, 'programs'), { recursive: true })
    fs.mkdirSync(path.join(folder, 'artifacts'), { recursive: true })
    for (const program of programs) writeText(path.join(folder, program.file), program.text)
    for (const asset of report.assets || []) writeText(path.join(folder, asset.name), asset.content)
    writeText(path.join(folder, 'report.md'), report.markdown)
    writeText(path.join(folder, 'report.html'), report.html)
    const job = {
      schema: JOB_SCHEMA,
      version: 3,
      name,
      generatedAt: new Date().toISOString(),
      source,
      brand,
      brands: programs.map((program) => ({ id: program.id, brand: program.id, label: program.label, file: program.file, lines: program.lines, family: program.family })),
      axes: 3,
      stock: { ...stock, topZ: 0, bottomZ: -stock.z },
      setup: plan.setup,
      target: encodeTarget(target),
      result: {
        mesh: preview.mesh,
        field: preview.field,
        contours: preview.contours,
        bbox: preview.bbox,
        removedVolume: simulation.stats.removedVolume,
        remainingVolume: simulation.stats.remainingVolume,
        cellSize: simulation.cellSize,
        durationSec: simulation.durationSec,
      },
      compare,
      plan: encodePlanForJob(plan),
      program: { brand: primary.id, label: primary.label, file: primary.file, text: primary.text },
      inspection,
      artifacts,
      warnings,
      limits: LIMITS,
    }
    const jobText = JSON.stringify(job)
    writeText(jobPath, jobText)
    if (jobText.length > 1.8 * 1024 * 1024) warnings.push('作业 JSON 超过 1.8 MB，右侧预览可能被宿主跳过；可减少图纸点数或改用更小毛坯。')
    const jobRelative = relativePath(workspace, jobPath)
    const files = {
      job: jobPath,
      report: path.join(folder, 'report.md'),
      html: path.join(folder, 'report.html'),
      stl: path.join(folder, artifacts.stl),
      compareSvg: path.join(folder, artifacts.compareSvg),
      toolpathSvg: path.join(folder, artifacts.toolpathSvg),
    }
    const deliverables = [
      deliverable(jobPath, 'other', 'CNC 加工报告（右侧预览：3D 成型 / 刀路 / 2D 对比 / 孔位）'),
      deliverable(files.report, 'other', 'CNC 加工报告（Markdown）'),
      deliverable(files.html, 'other', 'CNC 加工报告（自包含 HTML）'),
      deliverable(files.stl, 'other', '成型结果 3D 模型（STL）'),
      deliverable(files.compareSvg, 'other', '图纸与成型结果 2D 对比图（SVG）'),
      ...programs.slice(0, 3).map((program, index) => deliverable(path.join(folder, program.file), 'other', (index === 0 ? '主程序 · ' : '') + program.label + ' 后处理程序')),
    ].filter(Boolean)
    const output = outputSummary({ name, source, stock, plan, simulation, compare, programs, primary, brand, inspection, artifacts: { report: 'report.md', html: 'report.html', stl: artifacts.stl, compareSvg: artifacts.compareSvg, toolpathSvg: artifacts.toolpathSvg }, jobRelative })
    loggerOf(runCtx || {}).info('CNC 报告已生成：' + jobRelative)
    return {
      ok: true,
      output,
      durationMs: Date.now() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    return { ok: false, output: '', error: 'CNC 报告生成失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - started }
  }
}

async function reportFromProgram(args, runCtx, config) {
  const started = Date.now()
  const workspace = resolveWorkspace(runCtx, config)
  const permission = runCtx && runCtx.permission ? runCtx.permission : 'workspace-write'
  if (!workspace) return { ok: false, output: '', error: '缺少会话工作区，无法写入 CNC 报告。', durationMs: Date.now() - started }
  if (permission === 'readonly') return { ok: false, output: '', error: '当前为只读权限，无法写入 CNC 报告。', durationMs: Date.now() - started }
  try {
    const programPath = inputPath(workspace, args.program, 'CNC 程序')
    rejectReportFileAsProgram(programPath)
    const programText = readInput(programPath, 'CNC 程序')
    const fallbackName = path.basename(programPath, path.extname(programPath))
    const name = safeName(args.name || fallbackName, 'imported-program')
    const folder = path.join(workspace, 'cnc', name)
    const jobPath = path.join(folder, name + '.cnc')
    const overwrite = args.overwrite === true
    if (!workspace || !isInside(workspace, folder)) return { ok: false, output: '', error: '输出目录越出工作区，已拒绝写入。', durationMs: Date.now() - started }
    if (!overwrite && (fs.existsSync(jobPath) || fs.existsSync(path.join(folder, 'report.md')))) {
      return { ok: false, output: '', error: '同名 CNC 报告已存在：' + relativePath(workspace, folder) + '。需要覆盖时传 overwrite: true，或换一个 name。', durationMs: Date.now() - started }
    }
    const parsed = parseIsoProgram(programText, { name, material: args.material, defaultToolDiameter: args.defaultToolDiameter })
    let drawing = null
    let drawingPath = ''
    let target = null
    let targetStock = null
    let sheet = null
    let sheetWarnings = []
    if (args.drawing) {
      const rawDrawingPath = inputPath(workspace, args.drawing, '图纸')
      const rawExtension = path.extname(rawDrawingPath).toLowerCase()
      if ((rawExtension === '.pdf' || rawExtension === '.dwg')
        && !(Number(args.thickness) > 0)
        && !(args.stock && Number(args.stock.z) > 0)) {
        return { ok: false, output: '', error: 'PDF/DWG 只提取一张主视图，板厚/轴向高度必须显式传 thickness；不能静默按默认厚度对比。', durationMs: Date.now() - started }
      }
      if (isSheetDrawing(rawDrawingPath)) {
        const prepared = await prepareSheetDrawing({ sourcePath: rawDrawingPath, folder, pythonPath: config && config.pythonPath })
        drawingPath = prepared.dxfPath
        sheet = prepared.sheet
        sheetWarnings = prepared.warnings || []
      } else {
        drawingPath = rawDrawingPath
      }
      drawing = await inspectDrawing(drawingPath)
      if (drawing.kind === '2d') {
        const built = targetFromDrawing(drawing, {
          thickness: args.thickness,
          material: args.material,
          faceDepth: args.faceDepth,
          margin: args.margin,
          stock: args.stock,
          multipleParts: args.multipleParts === true,
        })
        target = built.target
        targetStock = built.stock
      } else {
        const stlPlan = planFromStl(drawing, { material: args.material, faceDepth: args.faceDepth, margin: args.margin })
        target = stlPlan.target
        targetStock = stlPlan.stock
      }
    }
    const stock = args.stock && typeof args.stock === 'object'
      ? {
          x: Number(args.stock.x) || parsed.stock.x,
          y: Number(args.stock.y) || parsed.stock.y,
          z: Number(args.stock.z) || parsed.stock.z,
          material: String(args.material || parsed.stock.material || '6061-T6 铝合金'),
          margin: parsed.stock.margin,
        }
      : targetStock
        ? { ...targetStock, material: String(args.material || targetStock.material || '6061-T6 铝合金') }
        : parsed.stock
    parsed.plan.stock = stock
    if (drawing && targetStock) {
      parsed.plan.warnings.push('程序刀路与图纸分别按各自包围盒中心对齐到毛坯中心；若两者坐标系不同，请在对比前先统一原点。')
    }
    const simulation = simulatePlan(parsed.plan, {})
    let compareField = null
    let compare
    if (target) {
      const targetGrid = buildTargetGrid(target, stock, { cellSize: (simulation.cellSize.x + simulation.cellSize.y) / 2 })
      compareField = buildCompareField({ target, targetGrid, resultGrid: simulation.grid, stock })
      compare = compareTarget({
        target,
        targetGrid,
        resultGrid: simulation.grid,
        stock,
        tolerance: args.tolerance !== undefined ? Number(args.tolerance) : (config && config.tolerance) || 0.3,
        plan: parsed.plan,
      })
    } else {
      compare = { available: false, mode: 'none', tolerance: 0, verdict: 'no-reference', verdictLabel: '无图纸基准', summary: null, holes: [], profiles: [], notes: ['没有提供图纸，无法做图纸差异对比；报告只包含刀路、成型结果与程序检查。'] }
    }
    const preview = buildPreviewResult({
      target,
      stock,
      grid: simulation.grid,
      mask: compareField ? compareField.mask : null,
      diff: compareField ? compareField.diff : null,
      diffBoundary: compareField ? compareField.boundary : null,
      timeGrid: simulation.timeGrid,
      durationSec: simulation.pathLength || simulation.durationSec,
      faceDepth: parsed.plan.faceDepth,
    })
    const brandId = args.brand ? String(args.brand) : parsed.brandId || 'fanuc'
    const brand = getBrand(brandId) || getBrand('fanuc')
    const posted = postProcess(parsed.plan, { brand: brand.id, name, stock, faceDepth: parsed.plan.faceDepth })
    const postedInspection = inspectPosted(posted.text, brand.id)
    const inspection = inspectionOf(parsed.diagnostics, postedInspection, simulation)
    const source = { kind: 'program', program: path.basename(programPath), format: path.extname(programPath).replace('.', ''), drawing: drawing ? path.basename(args.drawing || drawingPath) : '', detail: '导入程序 · ' + parsed.program.workOffset + (parsed.program.number ? ' · ' + parsed.program.number : '') + (sheet ? ' · 图纸 2D 主视图提取' : '') }
    if (sheet) source.sheet = sheet
    const warnings = []
    if (sheet) {
      for (const message of sheetWarnings) if (!warnings.includes(message)) warnings.push(message)
      warnings.push('PDF/DWG 按 2D 主视图生成基准：只比较外轮廓与通孔；凸台、台阶、倒角、盲孔深度不参与对比。')
    }
    for (const message of parsed.plan.warnings || []) if (!warnings.includes(message)) warnings.push(message)
    for (const message of simulation.diagnostics.filter((item) => item.severity !== 'info').map((item) => item.message)) if (!warnings.includes(message)) warnings.push(message)
    const report = buildReport({
      name,
      generatedAt: new Date().toISOString(),
      source,
      brand,
      brands: [{ id: brand.id, brand: brand.id, label: brand.label, file: name + '.' + brand.extension, lines: parsed.program.lines }],
      stock,
      setup: parsed.plan.setup,
      plan: parsed.plan,
      target,
      simulation,
      compare,
      inspection,
      programs: [{ id: brand.id, brand: brand.id, label: brand.label, file: path.basename(programPath), lines: parsed.program.lines, text: programText }],
      warnings,
      limits: LIMITS,
    })
    const artifacts = artifactPaths()
    fs.mkdirSync(path.join(folder, 'artifacts'), { recursive: true })
    for (const asset of report.assets || []) writeText(path.join(folder, asset.name), asset.content)
    writeText(path.join(folder, 'report.md'), report.markdown)
    writeText(path.join(folder, 'report.html'), report.html)
    const job = {
      schema: JOB_SCHEMA,
      version: 3,
      name,
      generatedAt: new Date().toISOString(),
      source,
      brand,
      brands: [{ id: brand.id, brand: brand.id, label: brand.label, file: path.basename(programPath), lines: parsed.program.lines }],
      axes: 3,
      stock: { ...stock, topZ: 0, bottomZ: -stock.z },
      setup: parsed.plan.setup,
      target: encodeTarget(target),
      result: {
        mesh: preview.mesh,
        field: preview.field,
        contours: preview.contours,
        bbox: preview.bbox,
        removedVolume: simulation.stats.removedVolume,
        remainingVolume: simulation.stats.remainingVolume,
        cellSize: simulation.cellSize,
        durationSec: simulation.durationSec,
      },
      compare,
      plan: encodePlanForJob(parsed.plan),
      program: { brand: brand.id, label: brand.label, file: path.basename(programPath), text: programText },
      inspection,
      artifacts,
      warnings,
      limits: LIMITS,
    }
    writeText(jobPath, JSON.stringify(job))
    const jobRelative = relativePath(workspace, jobPath)
    const primary = { lines: parsed.program.lines }
    const output = outputSummary({
      name,
      source,
      stock,
      plan: parsed.plan,
      simulation,
      compare,
      programs: [{ file: path.basename(programPath), label: brand.label }],
      primary,
      brand,
      inspection,
      artifacts: { report: 'report.md', html: 'report.html', stl: artifacts.stl, compareSvg: artifacts.compareSvg },
      jobRelative,
    })
    const deliverables = [
      deliverable(jobPath, 'other', 'CNC 加工报告（右侧预览：3D 成型 / 刀路 / 2D 对比 / 孔位）'),
      deliverable(path.join(folder, 'report.md'), 'other', 'CNC 加工报告（Markdown）'),
      deliverable(path.join(folder, 'report.html'), 'other', 'CNC 加工报告（自包含 HTML）'),
      deliverable(path.join(folder, artifacts.stl), 'other', '成型结果 3D 模型（STL）'),
      deliverable(path.join(folder, artifacts.compareSvg), 'other', '图纸与成型结果 2D 对比图（SVG）'),
    ].filter(Boolean)
    loggerOf(runCtx || {}).info('CNC 导入程序报告已生成：' + jobRelative)
    return { ok: true, output, durationMs: Date.now() - started, deliverables, deliverable: deliverables[0] }
  } catch (error) {
    return { ok: false, output: '', error: 'CNC 程序报告生成失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - started }
  }
}

async function inspectProgramTool(args, runCtx, config) {
  const started = Date.now()
  try {
    const workspace = resolveWorkspace(runCtx, config)
    const programPath = inputPath(workspace, args.program, 'CNC 程序')
    rejectReportFileAsProgram(programPath)
    const text = readInput(programPath, 'CNC 程序')
    const report = inspectIsoProgram(text, { defaultToolDiameter: args.defaultToolDiameter, material: args.material })
    const errors = report.diagnostics.filter((item) => item.severity === 'error')
    const warnings = report.diagnostics.filter((item) => item.severity === 'warning')
    const lines = [
      'CNC 程序检查：' + path.basename(programPath),
      '· 结论：' + (errors.length ? errors.length + ' 个错误' : warnings.length ? warnings.length + ' 个警告' : '未发现结构性异常') + '（' + report.program.workOffset + ' · ' + report.program.lines + ' 行）',
      '· 品牌识别：' + report.brand + ' / 轴数：3 / 刀具：' + report.tools.length + ' 把 / 工序：' + report.operations.length + ' 段',
      '· 毛坯推断：' + report.stock.x + ' × ' + report.stock.y + ' × ' + report.stock.z + ' mm',
      '· 刀路：切削 ' + report.stats.cuttingMm + ' mm / 快移 ' + report.stats.rapidMm + ' mm / 预计 ' + Math.max(1, Math.round(report.stats.estimatedSeconds / 60)) + ' 分钟',
      ...report.diagnostics.slice(0, 40).map((item) => '· [' + (item.severity === 'error' ? '错误' : item.severity === 'warning' ? '警告' : '提示') + '] L' + (item.line + 1) + ' ' + item.code + '：' + item.message),
      '',
      '需要和图纸对比或生成成型模型时，用 cnc_program_report 传入 drawing。',
    ]
    return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started }
  } catch (error) {
    return { ok: false, output: '', error: 'CNC 程序检查失败：' + (error instanceof Error ? error.message : String(error)), durationMs: Date.now() - started }
  }
}

function catalogText() {
  const brandLines = listBrands().map((brand) => '· ' + brand.id + '（' + brand.label + '，' + brand.family.toUpperCase() + '，.' + brand.extension + '）：' + brand.description)
  const templateLines = listTemplates().map((template) => '· ' + template.id + '（' + template.label + '）：' + template.description + ' 毛坯 ' + template.stock.x + '×' + template.stock.y + '×' + template.stock.z + ' mm，' + template.holes + ' 孔 / ' + template.pockets + ' 型腔。')
  return [
    'fabbox-cnc-sim · 三轴钻铣编程与加工报告',
    '',
    '品牌后处理（' + BRANDS.length + ' 个）：',
    ...brandLines,
    '',
    '内置模板：',
    ...templateLines,
    '',
    '图纸输入：DXF、SVG、PDF、DWG（2D 板件：外轮廓切断、内轮廓穿孔、圆孔钻削；PDF/DWG 整张图纸会自动提取单主视图，PDF 优先用同目录配套 DWG/DXF 的几何，只支持 2D 视图可表达的外轮廓+通孔）；STL（顶面高度场粗/精加工）。STEP 请先用 CAD 插件转换。',
    '已有程序：cnc_program_report 支持 ISO 程序（FANUC/Haas/Mitsubishi/Mazak/Okuma/GSK/HNC/KND/LinuxCNC/GRBL/Siemens ISO），HEIDENHAIN Klartext 不支持导入解析。',
    '',
    '工作流：',
    '1. cnc_program_generate（drawing 或 template + brand）生成程序、仿真与报告包；',
    '2. 用户点击 .cnc 在右侧查看交互报告：3D 成型、刀路、2D 图纸对比、孔位、检查；',
    '3. 已有程序用 cnc_program_report（可附 drawing）生成对比报告；',
    '4. 只查程序结构用 cnc_program_inspect。',
    '',
    '报告产物：report.md / report.html / .cnc 交互报告 / artifacts/toolpath.svg / result-3d.png / compare-2d.svg / section.svg / result.stl / toolpath.csv / holes.csv / report.json + programs/ 品牌程序。',
    '',
    '边界：只支持三轴钻削与铣削；Z 向高度场对比，倒扣/侧壁/让刀/热变形不体现；后处理与切削参数是示例，未经实机验证。',
  ].join('\n')
}

function wrapHandler(handler, settings) {
  return (args, runCtx) => handler(args || {}, runCtx, settings)
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const logger = loggerOf(ctx)
  const disposes = []
  const register = (definition, handler) => {
    disposes.push(ctx.tools.register({ definition, run: wrapHandler(handler, settings) }))
  }
  register({
    name: 'cnc_program_catalog',
    description: '列出 CNC 三轴钻铣支持的 ' + BRANDS.length + ' 个主流品牌后处理（FANUC/Siemens/Haas/Mitsubishi/Mazak/Okuma/Brother/GSK/HNC/KND/LinuxCNC/GRBL/HEIDENHAIN）、内置模板、图纸格式、报告产物与工作流。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
  }, async () => ({ ok: true, output: catalogText(), durationMs: 0 }))
  register({
    name: 'cnc_program_generate',
    description: '从 DXF/SVG/PDF/DWG/STL 图纸或内置模板生成三轴钻铣程序（PDF/DWG 自动提取 2D 主视图，可一次输出多个品牌后处理），做三轴钻铣仿真与图纸对比，并生成报告包（.cnc 交互报告、report.md/html、刀路 SVG、成型 3D STL/PNG、2D 对比 SVG、CSV）。',
    parameters: {
      type: 'object',
      properties: {
        drawing: { type: 'string', description: '工作区内 DXF/SVG/PDF/DWG/STL 图纸路径；PDF/DWG 会提取图框内主视图的 2D 外轮廓与通孔（PDF 优先同目录配套 DWG/DXF），与 template 二选一。' },
        template: { type: 'string', enum: ['mounting-plate', 'pocket-plate'], description: '内置模板；省略 drawing 时默认 mounting-plate。' },
        name: { type: 'string', description: '输出目录/文件名，默认图纸文件名或模板 id。' },
        brand: { type: ['string', 'array'], description: "品牌后处理 id、all 或 id 数组；默认 fanuc。可用值见 cnc_program_catalog。" },
        material: { type: 'string', description: '材料名称，默认 6061-T6 铝合金。' },
        thickness: { type: 'number', description: '2D 板厚 mm，默认 12。' },
        margin: { type: 'number', description: '毛坯单边余量 mm，默认 10。' },
        faceDepth: { type: 'number', description: '面铣深度 mm，默认 1。' },
        toolDiameter: { type: 'number', description: '轮廓/型腔平底刀直径 mm，默认 8。' },
        stepdown: { type: 'number', description: '每层下刀量 mm，默认 2.5。' },
        resolution: { type: 'number', description: 'STL 高度场分辨率，默认 220。' },
        finishStepover: { type: 'number', description: 'STL 精加工行距 mm，默认 1.6。' },
        tolerance: { type: 'number', description: '对比容差 mm，默认 0.3。' },
        stock: {
          type: 'object',
          description: '覆盖毛坯尺寸（mm）；2D 图纸默认按图纸包围盒 + margin。',
          properties: { x: { type: 'number' }, y: { type: 'number' }, z: { type: 'number' } },
          additionalProperties: false,
        },
        multipleParts: { type: 'boolean', description: '图纸有多个独立外轮廓时，是否按多件同板加工继续生成；默认 false，会把整张图纸/多视图判为无效输入并拒绝，避免 3D 成型出现互不相连的岛。' },
        process: { type: 'string', enum: ['auto', 'milling', 'turning'], description: '加工工艺：auto 自动识别（回转体走车削，棱柱件走铣削），默认 auto；可强制 milling 或 turning。' },
        length: { type: 'number', description: '棒料轴向长度 mm，DWG/PDF 解析失败的车削回退参数；与 diameter 一起使用。' },
        diameter: { type: 'number', description: '棒料外圆直径 mm，DWG/PDF 解析失败的车削回退参数；与 length 一起使用。' },
        liveTooling: {
          type: 'array',
          description: '车铣复合特征（仅 process=turning 生效）：在生成的回转体上追加非轴对称特征。每项形如 { type:"flat", z0, z1, planeOffset } 表示在 [z0,z1] 区间把 y>planeOffset 的点压到平面（扁方）；或 { type:"keyway", z0, z1, theta, width, depth } 表示在角度 theta 位置铣宽度 width、深度 depth 的键槽。',
          items: { type: 'object' },
        },
        overwrite: { type: 'boolean', description: '同名输出已存在时是否覆盖，默认 false。' },
      },
      additionalProperties: false,
    },
  }, generateJob)
  register({
    name: 'cnc_program_report',
    description: '把已有 ISO G 代码（FANUC/Haas/Mitsubishi/Mazak/Okuma/GSK/HNC/KND/LinuxCNC/GRBL/Siemens ISO）导入做三轴仿真，可附 DXF/SVG/PDF/DWG/STL 图纸做差异对比，并生成报告包（.cnc 交互报告、report.md/html、成型 3D 模型、2D 对比图、孔位表）。',
    parameters: {
      type: 'object',
      properties: {
        program: { type: 'string', description: '工作区内 ISO 程序路径（.nc/.gcode/.ngc/.mpf 等）。' },
        drawing: { type: 'string', description: '可选 DXF/SVG/PDF/DWG/STL 图纸，用于差异对比；PDF/DWG 自动提取 2D 主视图（PDF 优先同目录配套 DWG/DXF）。' },
        name: { type: 'string', description: '输出目录/文件名，默认程序文件名。' },
        brand: { type: 'string', description: '程序品牌标签（用于报告与静态检查），默认按程序头注释或 fanuc。' },
        material: { type: 'string', description: '材料名称。' },
        thickness: { type: 'number', description: '2D 图纸板厚 mm；省略时取程序推断毛坯高度。' },
        margin: { type: 'number', description: '毛坯单边余量 mm，默认 10。' },
        faceDepth: { type: 'number', description: '面铣基准深度 mm，默认 1。' },
        defaultToolDiameter: { type: 'number', description: '程序没有刀具表时按此直径近似平底刀，默认 6。' },
        tolerance: { type: 'number', description: '对比容差 mm，默认 0.3。' },
        stock: {
          type: 'object',
          description: '覆盖毛坯尺寸（mm）。',
          properties: { x: { type: 'number' }, y: { type: 'number' }, z: { type: 'number' } },
          additionalProperties: false,
        },
        multipleParts: { type: 'boolean', description: '对比图纸有多个独立外轮廓时，是否按多件同板继续；默认 false，拒绝整张图纸/多视图输入。' },
        overwrite: { type: 'boolean', description: '同名输出已存在时是否覆盖，默认 false。' },
      },
      required: ['program'],
      additionalProperties: false,
    },
  }, reportFromProgram)
  register({
    name: 'cnc_program_inspect',
    description: '静态检查已有 ISO CNC 程序的异常：不支持的 G/M、缺少主轴/进给/刀具、圆弧几何错误、毛坯越界、快移撞料、缺少结束指令等，返回带行号的错误/警告/提示。不做几何仿真。',
    parameters: {
      type: 'object',
      properties: {
        program: { type: 'string', description: '工作区内 ISO 程序路径。' },
        defaultToolDiameter: { type: 'number', description: '无刀具表时按此直径近似，默认 6。' },
        material: { type: 'string', description: '材料名称，可选。' },
      },
      required: ['program'],
      additionalProperties: false,
    },
  }, inspectProgramTool)
  logger.info('CNC 编程与报告插件已激活（三轴钻铣、' + BRANDS.length + ' 品牌后处理、加工报告）')
  return () => {
    for (const dispose of disposes) {
      try { dispose() } catch (error) { logger.warn('CNC 工具释放失败', error) }
    }
  }
}

export default { apply }
