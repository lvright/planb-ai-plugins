import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { FEATURE_OPS, featureScript } from './features.js'
import { repairSpec } from './repair.js'

const TOOL = 'image_cad_generate'
const TOOL_ANALYZE = 'image_cad_analyze'
const TOOL_VERIFY = 'image_cad_verify'
const TOOL_SKETCH_FEATURES = 'image_cad_sketch_features'
const TOOL_COMPARE = 'image_cad_compare'
const TOOL_CORRESPOND = 'image_cad_correspond'
const TOOL_DEFECTS = 'image_cad_defects'
const TOOL_REPAIR = 'image_cad_repair'
const TOOL_OPTIMIZE = 'image_cad_optimize'
const TOOL_OCR = 'image_cad_ocr'
const TOOL_TO_3D = 'image_cad_to_3d'
const OCR_RESULT = 'IMAGE_CAD_OCR_RESULT '
const TO_3D_RESULT = 'IMAGE_CAD_TO_3D_RESULT '
const ANALYZE_RESULT = 'IMAGE_CAD_ANALYZE_RESULT '
const BUILD_RESULT = 'IMAGE_CAD_BUILD_RESULT '
const CONVERT_RESULT = 'PLANB_CAD_CONVERT_RESULT '
const MAX_SCRIPT = 200000
const DEFAULT_TIMEOUT = 300
const PYTHON_CANDIDATES = [
  process.env.PLANB_IMAGE_CAD_PYTHON,
  '/opt/anaconda3/bin/python3',
  'python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  '/usr/bin/python3',
].filter(Boolean)
let cachedPython = null

function loggerOf(ctx) { return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error } }
function childEnv() {
  return {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: process.env.HOME || os.homedir(),
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
  }
}
function probePython(python) {
  try {
    const probe = spawnSync(python, ['-c', 'import importlib.util as u, sys; mods=["cadquery","OCP","ezdxf"]; sys.exit(0 if all(u.find_spec(m) for m in mods) else 1)'], { timeout: 30000, env: childEnv(), encoding: 'utf8', windowsHide: true })
    return probe.status === 0
  } catch { return false }
}
function resolvePython(config, logger) {
  if (cachedPython !== null) return cachedPython
  const configured = config && typeof config.pythonPath === 'string' ? config.pythonPath.trim() : ''
  const candidates = configured ? [configured, ...PYTHON_CANDIDATES.filter((item) => item !== configured)] : PYTHON_CANDIDATES
  for (const candidate of candidates) {
    if (probePython(candidate)) { cachedPython = candidate; logger.info('image-cad python ready', { python: candidate }); return candidate }
  }
  return null
}
function safeName(input) {
  const value = String(input || '图片建模').trim().replace(/[^\w\u4e00-\u9fa5.-]+/g, '_').replace(/^[._]+/, '').slice(0, 64)
  return value || '图片建模'
}
function resolveInput(input, workspace) {
  const value = String(input || '').trim()
  if (!value) return null
  const absolute = path.isAbsolute(value) ? value : path.join(workspace, value)
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return null
  return absolute
}
function resolveCadConvertRunner(config, pluginDir) {
  const configured = config && typeof config.cadConvertRunner === 'string' ? config.cadConvertRunner.trim() : ''
  const candidates = [
    configured && path.isAbsolute(configured) ? configured : '',
    path.join(pluginDir, '..', 'planb-cad-convert', 'host', 'runner.py'),
    path.join(os.homedir(), '.planb-dsh', 'plugins', 'planb-cad-convert', 'host', 'runner.py'),
    path.join(os.homedir(), '.planb-dsh-runtime', 'home', 'plugins', 'planb-cad-convert', 'host', 'runner.py'),
  ]
  return candidates.find((candidate) => candidate && fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()) || null
}
function runProcess(python, args, timeoutMs, stdinText) {
  return new Promise((resolve) => {
    const child = spawn(python, args, { env: childEnv(), windowsHide: true })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, timeoutMs)
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', (error) => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: String(error) }) })
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, stdout, stderr }) })
    if (stdinText !== undefined) { child.stdin.write(stdinText); child.stdin.end() }
  })
}
function parseResult(stdout, prefix) {
  const lines = String(stdout || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (!lines[index].startsWith(prefix)) continue
    try { return JSON.parse(lines[index].slice(prefix.length)) } catch { return null }
  }
  return null
}
function deliverable(file) {
  try {
    const stat = fs.statSync(file)
    return { id: 'imagecad-' + Math.random().toString(36).slice(2), name: path.basename(file), path: file, kind: /\.(step|stp|iges|igs|stl)$/i.test(file) ? 'drawing' : /\.(png|jpe?g|webp)$/i.test(file) ? 'image' : 'document', size: stat.size, createdAt: Date.now(), description: '图片重建交付物' }
  } catch { return null }
}

/**
 * 图片 OCR：macOS Vision 优先，回退 pytesseract；输出文字+包围盒+尺寸候选+ocr_available。
 * OCR 只给尺寸候选，不建立毫米关系；校准由 image_cad_to_3d 的显式校准完成。
 */
async function runOcrTool(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, output: '', error: '缺少会话工作区，无法保存识别结果。', durationMs: Date.now() - started }
  if (ctx && ctx.permission === 'readonly') return { ok: false, output: '', error: '当前为只读权限，无法保存识别结果。', durationMs: Date.now() - started }
  const image = resolveInput(args.image, workspace)
  if (!image) return { ok: false, output: '', error: '找不到输入图片，请确认图片路径后重试。', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) {
    return { ok: false, output: '', error: '未找到可用的图片识别环境，请在插件设置中指定可用的建模环境后重试。', durationMs: Date.now() - started }
  }
  const name = safeName(args.name || path.basename(image, path.extname(image)))
  const outDir = path.join(workspace, 'image-cad', 'ocr', name)
  const script = path.join(pluginDir, 'host', 'ocr_tool.py')
  if (!fs.existsSync(script)) return { ok: false, output: '', error: '插件组件不完整，无法识别图片文字；请重新安装插件后重试。', durationMs: Date.now() - started }
  const run = await runProcess(python, [script, JSON.stringify({ image, outputDir: outDir, name })], 180000)
  const payload = parseResult(run.stdout, OCR_RESULT)
  if (!payload) {
    return { ok: false, output: '', error: '图片文字识别没有返回结果，请确认图片清晰可读后重试。', durationMs: Date.now() - started }
  }
  if (payload.ok !== true) {
    const hint = payload.hint ? '\n下一步：' + String(payload.hint) : ''
    return { ok: false, output: '', error: String(payload.error || '图片文字识别未成功') + hint, durationMs: Date.now() - started }
  }
  const items = Array.isArray(payload.items) ? payload.items : []
  const dimensions = Array.isArray(payload.dimensions) ? payload.dimensions : []
  const lines = [
    '图片文字识别完成：识别到 ' + items.length + ' 段文字，尺寸候选 ' + dimensions.length + ' 个。',
    '· 识别状态：' + (payload.ocr_available ? '可用' : '不可用，请不要编造图上尺寸'),
    '· 像素坐标不是毫米：尺寸候选只用于核对与后续显式校准，不能直接当图纸尺寸。',
  ]
  const typeLabels = { length: '长度', diameter: '直径', radius: '半径', angle: '角度', thread: '螺纹' }
  for (const item of dimensions.slice(0, 20)) {
    lines.push('  - ' + String(item.text || '').trim() + ' → ' + (typeLabels[item.type] || '尺寸') + ' ' + item.value + '（置信度 ' + item.confidence + '）')
  }
  if (dimensions.length === 0) lines.push('  - 未识别到尺寸文字：让用户补充关键尺寸，或提供带标注的图纸/DPI 信息。')
  return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started }
}

function invalidDrawingFormats(value) {
  return value !== undefined && (!Array.isArray(value) || value.some((item) =>
    typeof item !== 'string' || !['pdf', 'dxf', 'svg', 'png', 'dwg'].includes(item.trim().toLowerCase())))
}

async function projectImageStep({ args, ctx, config, pluginDir, python, input, project, name, timeout, direct, mmPerPixel }) {
  const skipped = { status: 'disabled', files: [], warnings: [], meta: null }
  if (direct && args.includeDrawings === false) return skipped
  const runner = resolveCadConvertRunner(config, pluginDir)
  if (!runner) return { ...skipped, status: 'unavailable', warnings: ['未安装 planb-cad-convert，已保留三维与原始轮廓。'] }
  ctx?.onPhase?.('running', '生成二维工程图…')
  const formats = Array.isArray(args.formats2d) && args.formats2d.length
    ? [...new Set(args.formats2d.map((format) => format.trim().toLowerCase()))] : (direct ? ['pdf', 'dxf', 'svg'] : ['pdf', 'dxf', 'svg', 'png'])
  const request = {
    op: '3d_to_2d', input, outDir: path.join(project, '2d'), name: name + '-工程图',
    formats, sheet: direct ? 'six' : args.sheet || 'combined', paper: args.paper || 'auto',
    views: ['front', 'top', 'right', 'left', 'back', 'bottom'], partViews: ['front', 'top', 'right', 'iso'],
    includeParts: !direct, maxParts: 64, includeHidden: true, includeDimensions: true, includeBalloons: !direct,
    title: args.title || name, drawingNumber: args.drawingNumber || 'IMG-' + name.toUpperCase(),
    projection: args.projection === 'third' ? 'third' : 'first',
    imageProfile: direct, imageMmPerPixel: mmPerPixel,
  }
  const run = await runProcess(python, [runner], timeout, JSON.stringify(request) + '\n')
  const result = parseResult(run.stdout, CONVERT_RESULT)
  if (!result?.ok) return { ...skipped, status: 'failed', warnings: ['工程图生成未成功，请检查图纸转换插件与出图参数。'] }
  const files = [...new Set((Array.isArray(result.files) ? result.files : [])
    .map((item) => typeof item === 'string' ? item : item?.path)
    .filter((file) => {
      if (typeof file !== 'string' || path.dirname(path.resolve(file)) !== path.resolve(request.outDir)) return false
      const stat = fs.lstatSync(file, { throwIfNoEntry: false })
      return stat?.isFile() && stat.size > 0 && formats.includes(path.extname(file).toLowerCase().slice(1))
    }))]
  const pages = Number(result.stats?.pages || result.meta?.pages || 1)
  const missing = formats.filter((format) => files.filter((file) => file.toLowerCase().endsWith('.' + format)).length !==
    (format === 'pdf' ? 1 : pages))
  const warnings = Array.isArray(result.warnings) ? [...result.warnings] : []
  if (missing.length) warnings.push('工程图格式或页数不完整 ' + missing.join('、') + '，请复核转换器依赖。')
  return { status: missing.length ? 'partial' : 'ready', files, warnings, meta: result.meta }
}

async function imageTo3d(args, ctx, config, pluginDir) {
  const started = Date.now()
  if (invalidDrawingFormats(args.formats2d)) return { ok: false, error: '工程图格式设置无效，请提供有效的格式列表。', output: '', durationMs: 0 }
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, output: '', error: '缺少会话工作区，无法保存重建结果。', durationMs: Date.now() - started }
  if (ctx && ctx.permission === 'readonly') return { ok: false, output: '', error: '当前为只读权限，无法保存重建结果。', durationMs: Date.now() - started }
  const image = resolveInput(args.image, workspace)
  if (!image) return { ok: false, output: '', error: '找不到输入图片，请确认图片路径后重试。', durationMs: Date.now() - started }
  const calibration = args.calibration && typeof args.calibration === 'object' ? args.calibration : {}
  const mode = String(calibration.mode || '').toLowerCase()
  const hasCalibration = ['explicit', 'dpi', 'user', 'ocr'].includes(mode)
    || calibration.mmPerPixel !== undefined || calibration.dpi !== undefined
    || (calibration.knownMm !== undefined && calibration.knownPx !== undefined) || calibration.dimensionText !== undefined
  if (!hasCalibration) {
    return {
      ok: false, output: '', durationMs: Date.now() - started,
      error: '缺少毫米校准：请提供每像素毫米数、DPI、已知长度或图上标注尺寸（可先做图片文字识别）。'
        + '\n无校准不生成毫米几何，也不能声称可制造；请让用户提供 DPI、已知长度或图上标注尺寸。',
    }
  }
  const name = safeName(args.name || path.basename(image, path.extname(image)))
  const outDir = path.join(workspace, 'image-cad', name)
  const script = path.join(pluginDir, 'host', 'image_to_3d.py')
  if (!fs.existsSync(script)) return { ok: false, output: '', error: '插件组件不完整，无法重建图片；请重新安装插件后重试。', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, output: '', error: '未找到可用的图片重建环境，请在插件设置中指定可用的建模环境后重试。', durationMs: Date.now() - started }
  const sideImage = args.sideImage ? resolveInput(args.sideImage, workspace) : ''
  const request = {
    image,
    outputDir: outDir,
    name,
    calibration,
    ...(args.thickness !== undefined ? { thickness: args.thickness } : {}),
    ...(sideImage ? { sideImage } : {}),
    ...(args.sideMmPerPixel !== undefined ? { sideMmPerPixel: args.sideMmPerPixel } : {}),
    ...(args.threshold !== undefined ? { threshold: args.threshold } : {}),
  }
  const run = await runProcess(python, [script, JSON.stringify(request)], 300000)
  const payload = parseResult(run.stdout, TO_3D_RESULT)
  if (!payload) {
    return { ok: false, output: '', error: '图片重建没有返回结果，请确认图片是清晰线稿后重试。', durationMs: Date.now() - started }
  }
  if (payload.ok !== true) {
    return {
      ok: false, output: '',
      error: String(payload.error || '图片重建失败') + (payload.hint ? '\n下一步：' + String(payload.hint) : ''),
      durationMs: Date.now() - started,
    }
  }
  const calibrationInfo = payload.calibration || {}
  const drawings = await projectImageStep({
    args, ctx, config, pluginDir, python, input: payload.files.step, project: outDir,
    name, timeout: 300000, direct: true, mmPerPixel: calibrationInfo.mmPerPixel,
  })
  const report = JSON.parse(await fsp.readFile(payload.reconPath, 'utf8'))
  report.drawings = drawings
  await fsp.writeFile(payload.reconPath, JSON.stringify(report, null, 2))
  const lines = [
    '图片板件已重建：已生成 1∶1 毫米轮廓图、三维模型、网格和原图叠图。',
    '· 校准来源：' + ({ explicit: '显式校准', dpi: '图片分辨率', user: '已知长度', ocr: '图上标注' }[calibrationInfo.source] || '其他来源') + '（可信度 ' + String(calibrationInfo.confidence || '-') + '，每像素 ' + String(calibrationInfo.mmPerPixel) + ' 毫米）',
    '· 板厚：' + String(payload.thicknessMm) + ' mm（来源 ' + ({ explicit: '显式指定', 'side-view': '侧视图推断' }[payload.thicknessSource] || '其他来源') + '）',
    '· 外形尺寸：' + (payload.bboxMm || []).join(' × ') + ' mm；体积 ' + payload.volumeMm3 + ' mm³；孔 ' + payload.holeCount + ' 个',
    '· 长圆槽 ' + (payload.openingsMm || []).filter((item) => item.kind === 'slot').length + ' 个，矩形窗 ' +
      (payload.openingsMm || []).filter((item) => item.kind === 'rectangle').length + ' 个',
    '· 需人工确认：' + (payload.needsReview ? '是（必须人工复核，不能直接声称已通过自检或可制造）' : '否'),
  ]
  for (const assumption of payload.assumptions || []) lines.push('  - 假设：' + assumption)
  for (const reason of payload.reviewReasons || []) lines.push('  - 待确认：' + reason)
  const files = payload.files && typeof payload.files === 'object' ? payload.files : {}
  const deliverables = []
  for (const key of ['step', 'dxf', 'stl', 'png', 'preview']) {
    const file = files[key]
    if (typeof file !== 'string' || !fs.existsSync(file)) continue
    const item = deliverable(file)
    if (item) { item.description = '图片重建 · ' + name; deliverables.push(item) }
  }
  for (const file of drawings.files) {
    const item = deliverable(file)
    if (item) deliverables.push({ ...item, description: '图片重建工程图 · ' + name })
    lines.push('· 工程图 ' + path.relative(workspace, file))
  }
  for (const warning of drawings.warnings) lines.push('· ' + warning)
  return {
    ok: true, output: lines.join('\n'), durationMs: Date.now() - started,
    payload: { drawings, needsReview: payload.needsReview, reconPath: payload.reconPath },
    ...(deliverables.length > 0 ? { deliverable: deliverables[0], deliverables } : {}),
  }
}

async function analyzeImages(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法保存分析结果。', output: '', durationMs: Date.now() - started }
  if (ctx && ctx.permission === 'readonly') return { ok: false, error: '当前为只读权限，无法保存分析结果。', output: '', durationMs: Date.now() - started }
  const rawImages = Array.isArray(args.images) && args.images.length ? args.images : [args.image]
  const images = rawImages.map((value) => resolveInput(value, workspace)).filter(Boolean)
  if (!images.length) return { ok: false, error: '找不到输入图片，请确认图片路径后重试。', output: '', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的图片分析环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const name = safeName(args.name || '图片分析')
  const project = path.join(workspace, 'image-cad', name)
  const outDir = path.join(project, 'analysis')
  await fsp.mkdir(path.join(project, 'source'), { recursive: true })
  const copied = []
  for (const image of images) {
    const target = path.join(project, 'source', path.basename(image))
    await fsp.copyFile(image, target)
    copied.push(target)
  }
  const requestPath = path.join(project, 'analysis-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ outDir, images: copied, removeText: args.removeText === true }, null, 2))
  ctx?.onPhase?.('running', '提取线框与 2D 结构…')
  const timeout = Math.max(30, Math.min(300, Number(args.timeoutSeconds || (config && config.timeoutSeconds) || 120) || 120)) * 1000
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'analyze.py'), requestPath], timeout)
  const result = parseResult(run.stdout, ANALYZE_RESULT)
  if (!result || !result.ok) return { ok: false, error: '线框分析未成功，请确认图片清晰可读后重试。', output: '', durationMs: Date.now() - started }
  const files = []
  for (let index = 0; index < (result.views || []).length; index += 1) {
    const viewNo = index + 1
    for (const suffix of ['线框轮廓.svg', '线框轮廓.dxf', '边缘叠加.png']) {
      const candidate = path.join(outDir, '视图' + viewNo + '-' + suffix)
      if (fs.existsSync(candidate)) files.push(candidate)
    }
  }
  const first = result.views && result.views[0] ? result.views[0] : {}
  const output = [
    '线框分析完成：' + copied.map((item) => path.basename(item)).join(', '),
    '图片数量：' + String((result.views || []).length),
    '线段：' + String(first.lines?.length || 0) + '，圆：' + String(first.circles?.length || 0) + '，闭合轮廓：' + String(first.contours?.length || 0),
    '方向约束：平行 ' + String(first.constraints?.parallel?.length || 0) + '，垂直 ' + String(first.constraints?.perpendicular?.length || 0),
    '视图：' + String(first.views?.length || 0) + '，尺寸候选：' + String(first.dimensions?.length || 0),
    '尺寸识别：' + (first.ocr_available ? '可用（需人工确认）' : '不可用，需要用户提供尺寸'),
    '线框轮廓与边缘叠加图已生成，可继续提取特征或建模。',
    '注意：像素线框不是毫米尺寸；下一步必须结合尺寸识别结果、用户尺寸和多视图约束。',
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, deliverables: files.map(deliverable).filter(Boolean) }
}

const MATE_TYPES = new Set(['coaxial', 'planar', 'revolute', 'prismatic', 'fixed', 'screw', 'gear', 'hinge'])

function validateImageSpec(spec) {
  const errors = []
  const warnings = []
  const product = spec && spec.product && typeof spec.product === 'object' ? spec.product : null
  const partType = String((product && (product.family || product.type)) || (spec && spec.part_type) || '').trim()
  if (!product) errors.push('缺少产品说明：请先说明整体是什么产品，再补充零件信息。')
  if (!partType) errors.push('缺少产品类别。')
  const confidence = String((product && product.confidence) || (spec && spec.confidence) || '').toLowerCase()
  if (!['high', 'medium', 'low'].includes(confidence)) errors.push('可信度必须为高、中、低之一。')
  if (confidence !== 'high' && (!spec || spec.confirmed !== true)) errors.push('可信度不是高时，必须先由用户确认后再继续。')
  if (!spec || !spec.dimensions || typeof spec.dimensions !== 'object' || Array.isArray(spec.dimensions) || Object.keys(spec.dimensions).length === 0) errors.push('缺少关键尺寸：请先取得、估算并确认主要尺寸。')
  const partSpecs = spec && Array.isArray(spec.part_specs) ? spec.part_specs : []
  const ids = new Set()
  for (const [index, part] of partSpecs.entries()) {
    const id = String((part && (part.id || part.name)) || '').trim()
    if (!id) errors.push('第 ' + (index + 1) + ' 个零件缺少名称。')
    else if (ids.has(id)) errors.push('零件清单中存在重复零件：' + id)
    else ids.add(id)
    if (!part || !part.dimensions || typeof part.dimensions !== 'object' || Object.keys(part.dimensions).length === 0) errors.push((id || ('第 ' + (index + 1) + ' 个零件')) + ' 缺少关键尺寸')
    if (part?.source?.calibrated === false) errors.push(id + ' 未经毫米校准，请标定后重新提取特征')
    if (part?.source?.thicknessSource === 'default') errors.push(id + ' 使用预览默认板厚，请指定真实厚度或添加已标定侧视图')
    if (part?.source?.reviewReasons?.length && spec?.confirmed !== true) {
      errors.push(id + ' 的轮廓存在待核项，请复核后确认。' + part.source.reviewReasons.join('；'))
    }
    if (part && part.features !== undefined && !Array.isArray(part.features)) errors.push((id || ('第 ' + (index + 1) + ' 个零件')) + ' 的特征清单格式不正确')
    for (const feature of (part && Array.isArray(part.features) ? part.features : [])) {
      if (!FEATURE_OPS.has(String(feature && feature.op || ''))) errors.push((id || ('第 ' + (index + 1) + ' 个零件')) + ' 含有不支持的特征类型。')
    }
  }
  if (partSpecs.length > 1 && !(spec && spec.assembly)) errors.push('多零件必须提供装配关系。')
  const assembly = spec && spec.assembly && typeof spec.assembly === 'object' ? spec.assembly : null
  if (assembly) {
    const mateParts = new Set(Array.isArray(assembly.parts) ? assembly.parts.map(String) : Array.from(ids))
    if (ids.size && (mateParts.size !== ids.size || [...ids].some((id) => !mateParts.has(id)))) {
      errors.push('装配零件清单与零件清单不一致。')
    }
    for (const [index, mate] of (Array.isArray(assembly.mates) ? assembly.mates : []).entries()) {
      const a = String(mate && mate.a || '')
      const b = String(mate && mate.b || '')
      if (!a || !b) errors.push('第 ' + (index + 1) + ' 条装配连接缺少关联零件。')
      else if (a === b) errors.push('第 ' + (index + 1) + ' 条装配连接不能连接同一个零件。')
      else {
        if (mateParts.size && !mateParts.has(a)) errors.push('装配连接引用了不存在的零件：' + a)
        if (mateParts.size && !mateParts.has(b)) errors.push('装配连接引用了不存在的零件：' + b)
      }
      if (!MATE_TYPES.has(String(mate && mate.type || ''))) errors.push('不支持的装配连接类型。')
    }
  }
  if (/hinge|合页|铰链/i.test(partType)) {
    const hinge = spec && spec.hinge && typeof spec.hinge === 'object' ? spec.hinge : {}
    const required = ['hinge_type', 'leaf_length', 'leaf_width', 'leaf_thickness', 'pin_diameter', 'knuckle_count', 'hole_diameter', 'hole_spacing', 'hole_count']
    const missing = required.filter((key) => hinge[key] === undefined || hinge[key] === null || hinge[key] === '')
    const hingeLabels = { hinge_type: '类型', leaf_length: '叶片长度', leaf_width: '叶片宽度', leaf_thickness: '叶片厚度', pin_diameter: '销径', knuckle_count: '节数', hole_diameter: '孔径', hole_spacing: '孔距', hole_count: '孔数' }
    if (missing.length) errors.push('合页/铰链方案缺少以下参数：' + missing.map((key) => hingeLabels[key] || key).join('、'))
  }
  if (!partSpecs.length) warnings.push('未提供零件清单：当前只有整体说明，缺少逐零件描述。')
  return { ok: errors.length === 0, errors, warnings, productType: partType, confidence, partCount: partSpecs.length }
}

async function verifyProject(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法保存验收结果。', output: '', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的模型验收环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  const assembly = args.assembly ? resolveInput(args.assembly, workspace) : (project ? path.join(project, '3d', '装配体.step') : null)
  if (!assembly || !fs.existsSync(assembly)) return { ok: false, error: '找不到装配模型文件，请确认项目已生成三维模型。', output: '', durationMs: Date.now() - started }
  const drawingDir = args.drawingDir ? (path.isAbsolute(args.drawingDir) ? args.drawingDir : path.join(workspace, args.drawingDir)) : (project ? path.join(project, '2d') : '')
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : path.join(project || path.dirname(assembly), 'verify')
  await fsp.mkdir(outDir, { recursive: true })
  const requestPath = path.join(outDir, 'verify-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ assembly, spec: args.spec || {}, drawingDir, outDir,
    drawingFiles: args.drawingFiles, drawingStatus: args.drawingStatus }, null, 2))
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'verify.py'), requestPath], 120000)
  const report = parseResult(run.stdout, 'IMAGE_CAD_VERIFY_RESULT ')
  if (!report) return { ok: false, error: '模型验收没有返回结果，请确认项目文件完整后重试。', output: '', durationMs: Date.now() - started }
  const reportFile = path.join(outDir, '验收报告.md')
  const files = fs.existsSync(reportFile) ? [reportFile] : []
  const bbox = report.checks?.bbox || {}
  const axisLabels = { x: '长', y: '宽', z: '高' }
  const output = [
    report.passed ? '验收通过。' : '验收未通过。',
    '· 几何有效性：' + (report.checks?.valid ? '有效' : '无效') + '；实体数：' + String(report.checks?.solids || 0),
    '· 外形尺寸：' + [bbox.x, bbox.y, bbox.z].map((value) => value === undefined ? '-' : value).join(' × ') + ' mm；体积：' + String(report.checks?.volume ?? '-') + ' mm³',
    '· 尺寸对比：' + ((report.dimensions || []).map((item) => (axisLabels[item.axis] || item.axis) + '方向 实际 ' + item.actual + ' / 期望 ' + item.expected + (item.pass ? '，通过' : '，未通过')).join('；') || '未对比'),
    '· 图纸文件：' + String(report.drawingFiles?.length || 0) + ' 个',
    '· 问题：' + ((report.errors || []).join('；') || '无'),
    '· 提醒：' + ((report.warnings || []).join('；') || '无'),
    '· 验收报告：' + path.relative(workspace, reportFile),
  ].join('\n')
  return { ok: report.passed === true, report, output, durationMs: Date.now() - started, deliverables: files.map(deliverable).filter(Boolean) }
}

async function sketchFeatures(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法保存特征结果。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  const analysis = args.analysis ? (path.isAbsolute(args.analysis) ? args.analysis : path.join(workspace, args.analysis)) : (project ? path.join(project, 'analysis', 'analysis.json') : '')
  if (!analysis || !fs.existsSync(analysis)) return { ok: false, error: '找不到分析结果文件，请先完成线框分析后再提取特征。', output: '', durationMs: Date.now() - started }
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : path.dirname(analysis)
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的特征提取环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  // 多视图厚度：sideAnalysis 允许直接传第二个 analysis.json；不传时用同一 analysis.json 的 sideViewIndex。
  let sideAnalysis = ''
  if (args.sideAnalysis) {
    sideAnalysis = path.isAbsolute(args.sideAnalysis) ? args.sideAnalysis : path.join(workspace, args.sideAnalysis)
    if (!fs.existsSync(sideAnalysis)) return { ok: false, error: '找不到指定的侧视图分析结果文件。', output: '', durationMs: Date.now() - started }
  }
  const request = {
    analysis, outDir, partName: args.partName || '零件', widthMm: args.widthMm, heightMm: args.heightMm,
    mmPerPixel: args.mmPerPixel, viewIndex: args.viewIndex || 0,
  }
  // 显式厚度只在调用方真正给出时透传；不传时交给 sketch_features.py 从侧视图推断或默认 3 mm。
  if (args.thickness != null) request.thickness = args.thickness
  if (sideAnalysis) request.sideAnalysis = sideAnalysis
  if (Number.isFinite(Number(args.sideViewIndex))) request.sideViewIndex = Number(args.sideViewIndex)
  if (args.sideKnownWidthMm != null) request.sideKnownWidthMm = args.sideKnownWidthMm
  const requestPath = path.join(outDir, 'sketch-features-request.json')
  await fsp.mkdir(outDir, { recursive: true })
  await fsp.writeFile(requestPath, JSON.stringify(request, null, 2))
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'sketch_features.py'), requestPath], 120000)
  const result = parseResult(run.stdout, 'IMAGE_CAD_SKETCH_FEATURES_RESULT ')
  if (!result || !result.ok) return { ok: false, error: '特征提取未成功：' + (result?.error || '请确认分析结果完整后重试。'), output: '', durationMs: Date.now() - started }
  const file = path.join(outDir, 'features.json')
  const circleFilter = result.circleFilter || {}
  const thicknessInfo = result.thickness || {}
  const thicknessSourceLabel = { explicit: '调用方显式指定', side_view: '侧视图推断', default: '默认值（必须人工确认）' }[thicknessInfo.source] || String(thicknessInfo.source || '未知')
  const featureLabels = { extrude: '外形拉伸', hole: '圆孔', slot: '长圆槽', window: '矩形窗', box: '方块', cylinder: '圆柱', fillet: '圆角' }
  const dims = result.part.dimensions || {}
  const output = [
    '特征提取完成。',
    '零件：' + result.part.id + '，尺寸：' + [dims.x, dims.y, dims.z].join(' × ') + ' mm',
    '特征：' + result.part.features.map((feature) => featureLabels[feature.op] || '特征').join('、'),
    '圆校验：分析圆 ' + String(circleFilter.inputCircles ?? '?') + ' 个（板内 ' + String(circleFilter.insideProfileCircles ?? '?') + '）→ 保留孔 ' + String(circleFilter.kept ?? '?') + ' 个，过滤 ' + String((circleFilter.dropped || []).length) + ' 个' +
      ((circleFilter.dropped || []).length ? '（' + Array.from(new Set((circleFilter.dropped || []).map((item) => item.reason))).join('、') + '）' : ''),
    '厚度：' + String(thicknessInfo.value ?? '?') + ' mm（来源：' + thicknessSourceLabel + '）' +
      (thicknessInfo.source === 'side_view' && thicknessInfo.sideView ? '，侧视图厚度 ' + String(thicknessInfo.sideView.thicknessPx) + ' px @ ' + String(thicknessInfo.sideView.sideMmPerPixel) + ' mm/px' : ''),
    '边缘支撑校验：' + (circleFilter.edgeChecked ? '已开启（按圆周边缘核对）' : '未开启（缺少边缘图）'),
    '校准：' + (result.calibrated ? '是' : '否（仅可预览，禁止用于制造）'),
    '提醒：' + ((result.warnings || []).join('；') || '无'),
    result.calibrated && thicknessInfo.source !== 'default'
      ? '请复核开口、孔深与尺寸后，将特征用于图片转三维建模。'
      : '仅可预览。请指定毫米比例与真实板厚后重新提取特征。',
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, payload: result }
}

async function compareHlr(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法进行轮廓对比。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  const assembly = args.assembly ? resolveInput(args.assembly, workspace) : (project ? path.join(project, '3d', '装配体.step') : null)
  const analysis = args.analysis ? (path.isAbsolute(args.analysis) ? args.analysis : path.join(workspace, args.analysis)) : (project ? path.join(project, 'analysis', 'analysis.json') : null)
  if (!assembly || !fs.existsSync(assembly)) return { ok: false, error: '找不到装配模型文件，请确认项目已生成三维模型。', output: '', durationMs: Date.now() - started }
  if (!analysis || !fs.existsSync(analysis)) return { ok: false, error: '找不到分析结果文件，请先完成线框分析。', output: '', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的轮廓对比环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : path.join(project || path.dirname(assembly), 'verify')
  await fsp.mkdir(outDir, { recursive: true })
  const requestPath = path.join(outDir, 'hlr-compare-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ assembly, analysis, outDir,
    chamferThreshold: args.chamferThreshold || 0.12, iouThreshold: args.iouThreshold || 0.03 }, null, 2))
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'compare_hlr.py'), requestPath], 180000)
  const report = parseResult(run.stdout, 'IMAGE_CAD_HLR_COMPARE_RESULT ')
  if (!report || !report.ok) return { ok: false, error: '轮廓对比未成功，请确认模型与分析结果完整后重试。', output: '', durationMs: Date.now() - started }
  const viewLabels = { front: '主视', back: '后视', top: '俯视', bottom: '仰视', left: '左视', right: '右视', iso: '轴测' }
  const output = [
    report.rollback ? '模型与图纸轮廓差异较大，建议回退：请检查视图方向与轮廓是否匹配。' : report.needsReview ? '轮廓对比需要人工复核。' : '轮廓对比通过。',
    '· 最佳匹配视图：' + (viewLabels[report.bestView] || '视图') + '，来源视图：' + (viewLabels[report.best?.sourceView] || '未识别'),
    '· 平均边线偏差：' + report.best?.chamfer + '；轮廓重合度：' + report.best?.iou,
    '· 对齐：旋转 ' + String(report.best?.rotation || 0) + '°，镜像 ' + (report.best?.mirror ? '是' : '否'),
    '· 差异区域：缺失 ' + String(report.best?.missingRegions?.length || 0) + ' 处，多余 ' + String(report.best?.extraRegions?.length || 0) + ' 处',
    '· 建议：' + ((report.repairHints || []).join('；') || '无'),
    '· 说明：' + (report.note || '视图方向与遮挡仍需人工确认。'),
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, report }
}

async function correspondProject(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法进行边缘对应。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  const assembly = args.assembly ? resolveInput(args.assembly, workspace) : (project ? path.join(project, '3d', '装配体.step') : null)
  const analysis = args.analysis ? (path.isAbsolute(args.analysis) ? args.analysis : path.join(workspace, args.analysis)) : (project ? path.join(project, 'analysis', 'analysis.json') : null)
  if (!assembly || !fs.existsSync(assembly)) return { ok: false, error: '找不到装配模型文件，请确认项目已生成三维模型。', output: '', durationMs: Date.now() - started }
  if (!analysis || !fs.existsSync(analysis)) return { ok: false, error: '找不到分析结果文件，请先完成线框分析。', output: '', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的边缘对应环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : path.join(project || path.dirname(assembly), 'verify')
  await fsp.mkdir(outDir, { recursive: true })
  const requestPath = path.join(outDir, 'correspond-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ assembly, analysis, outDir }, null, 2))
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'correspond.py'), requestPath], 120000)
  const report = parseResult(run.stdout, 'IMAGE_CAD_CORRESPOND_RESULT ')
  if (!report || !report.ok) return { ok: false, error: '边缘对应未成功，请确认模型与分析结果完整后重试。', output: '', durationMs: Date.now() - started }
  const viewLabels = { front: '主视', back: '后视', top: '俯视', bottom: '仰视', left: '左视', right: '右视', iso: '轴测' }
  const output = [
    '边缘对应完成（' + (viewLabels[report.view] || '视图') + '）。',
    '· 匹配 ' + report.matched + ' 条，缺失 ' + report.missing + ' 条，多余 ' + report.extra + ' 条',
    '· 比例差：' + report.scaleRatio,
    '· 建议：' + ((report.repairHints || []).join('；') || '无'),
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, report }
}

async function mapDefects(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法整理缺陷。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  const analysis = args.analysis ? (path.isAbsolute(args.analysis) ? args.analysis : path.join(workspace, args.analysis)) : (project ? path.join(project, 'analysis', 'analysis.json') : null)
  const correspondence = args.correspondence ? (path.isAbsolute(args.correspondence) ? args.correspondence : path.join(workspace, args.correspondence)) : (project ? path.join(project, 'verify', 'correspondence.json') : null)
  if (!analysis || !fs.existsSync(analysis)) return { ok: false, error: '找不到分析结果文件，请先完成线框分析。', output: '', durationMs: Date.now() - started }
  if (!correspondence || !fs.existsSync(correspondence)) return { ok: false, error: '找不到边缘对应结果，请先完成边缘对应。', output: '', durationMs: Date.now() - started }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的缺陷分析环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : path.dirname(correspondence)
  await fsp.mkdir(outDir, { recursive: true })
  const requestPath = path.join(outDir, 'defects-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ analysis, correspondence, outDir }, null, 2))
  const run = await runProcess(python, [path.join(pluginDir, 'host', 'defect_map.py'), requestPath], 120000)
  const report = parseResult(run.stdout, 'IMAGE_CAD_DEFECTS_RESULT ')
  if (!report || !report.ok) return { ok: false, error: '缺陷分类未成功，请确认分析结果与边缘对应结果完整后重试。', output: '', durationMs: Date.now() - started }
  const output = [
    '缺陷分类完成。',
    '· 孔/圆缺失：' + report.counts.hole_or_circle_missing,
    '· 轮廓缺失：' + report.counts.profile_edge_missing,
    '· 多余边：' + report.counts.extra_edge,
    '· 修复建议：' + ((report.repairPlan || []).map((item) => ({ scale: '比例缩放', add: '补充特征', remove: '移除特征' }[item.op] || '调整参数')).join('；') || '无'),
    '· 自动拓扑修改：否（需用户确认）',
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, report }
}

async function repairProject(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法生成修复方案。', output: '', durationMs: Date.now() - started }
  const project = args.project ? (path.isAbsolute(args.project) ? args.project : path.join(workspace, args.project)) : ''
  let spec = args.spec && typeof args.spec === 'object' ? args.spec : null
  if (!spec && project) {
    const specPath = path.join(project, 'spec.json')
    if (fs.existsSync(specPath)) spec = JSON.parse(await fsp.readFile(specPath, 'utf8')).spec || null
  }
  if (!spec) return { ok: false, error: '缺少方案内容，无法生成修复方案。', output: '', durationMs: Date.now() - started }
  const correspondencePath = args.correspondence ? (path.isAbsolute(args.correspondence) ? args.correspondence : path.join(workspace, args.correspondence)) : (project ? path.join(project, 'verify', 'correspondence.json') : null)
  const defectsPath = args.defects ? (path.isAbsolute(args.defects) ? args.defects : path.join(workspace, args.defects)) : (project ? path.join(project, 'verify', 'defects.json') : null)
  if (!correspondencePath || !fs.existsSync(correspondencePath)) return { ok: false, error: '找不到边缘对应结果，请先完成边缘对应。', output: '', durationMs: Date.now() - started }
  const correspondence = JSON.parse(await fsp.readFile(correspondencePath, 'utf8'))
  const defects = defectsPath && fs.existsSync(defectsPath) ? JSON.parse(await fsp.readFile(defectsPath, 'utf8')) : {}
  const repaired = repairSpec(spec, correspondence, defects)
  const outDir = args.outDir ? (path.isAbsolute(args.outDir) ? args.outDir : path.join(workspace, args.outDir)) : (project ? path.join(project, 'verify') : path.dirname(correspondencePath))
  await fsp.mkdir(outDir, { recursive: true })
  const file = path.join(outDir, 'repair.json')
  const repairedPath = path.join(outDir, 'spec.repaired.json')
  const payload = { ok: true, ...repaired }
  await fsp.writeFile(file, JSON.stringify(payload, null, 2))
  await fsp.writeFile(repairedPath, JSON.stringify(repaired.spec, null, 2))
  const kindLabels = { hole_or_circle_missing: '孔或圆缺失', profile_edge_missing: '轮廓缺失', extra_edge: '多余边' }
  const output = [
    '修复方案已生成。',
    '· 修复内容：' + (repaired.changes.map((item) => '比例缩放 ' + (item.factor || '')).join('；') || '无参数修改'),
    '· 未解决缺陷：' + (repaired.unresolved.map((item) => (kindLabels[item.kind] || '缺陷') + ' ' + item.count + ' 处').join('；') || '无'),
    '· 自动拓扑修改：否',
    '· 下一步：确认修复方案后重新生成三维模型与二维图纸。',
  ].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, payload }
}

async function optimizeProject(args, ctx, config, pluginDir) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法执行自动优化。', output: '', durationMs: Date.now() - started }
  const name = safeName(args.name || '图片建模')
  const project = path.join(workspace, 'image-cad', name)
  if (!fs.existsSync(project)) return { ok: false, error: '项目不存在：' + path.relative(workspace, project), output: '', durationMs: Date.now() - started }
  const sourceDir = path.join(project, 'source')
  const image = args.image ? resolveInput(args.image, workspace) : (fs.existsSync(sourceDir) ? (fs.readdirSync(sourceDir).filter((entry) => /\.(png|jpe?g|webp|bmp)$/i.test(entry)).map((entry) => path.join(sourceDir, entry))[0] || null) : null)
  if (!image) return { ok: false, error: '找不到源图片', output: '', durationMs: Date.now() - started }
  let currentSpec = args.spec && typeof args.spec === 'object' ? args.spec : null
  if (!currentSpec && fs.existsSync(path.join(project, 'spec.json'))) currentSpec = JSON.parse(await fsp.readFile(path.join(project, 'spec.json'), 'utf8')).spec || null
  if (!currentSpec) return { ok: false, error: '找不到项目方案内容，请先生成方案后再优化。', output: '', durationMs: Date.now() - started }
  const maxIterations = Math.max(1, Math.min(5, Number(args.maxIterations) || 3))
  const history = []
  let lastGenerate = null
  let lastRepair = null
  let stopReason = 'max_iterations'
  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    ctx?.onPhase?.('running', '迭代 ' + iteration + '/' + maxIterations + '：生成与对比…')
    lastGenerate = await generate({ image, name, spec: currentSpec, formats2d: args.formats2d || ['png', 'dxf'], paper: args.paper || 'auto' }, ctx, config, pluginDir)
    if (!lastGenerate.ok) { history.push({ iteration, stage: 'generate', ok: false, error: lastGenerate.error }); stopReason = 'generate_failed'; break }
    lastRepair = await repairProject({ project: path.relative(workspace, project) }, ctx, config, pluginDir)
    if (!lastRepair.ok) { history.push({ iteration, stage: 'repair', ok: false, error: lastRepair.error }); stopReason = 'repair_failed'; break }
    history.push({ iteration, ok: true, changes: lastRepair.payload.changes, unresolved: lastRepair.payload.unresolved })
    if (!lastRepair.payload.changes.length) { stopReason = 'no_parameter_change'; break }
    if (!lastRepair.payload.autoApplicable) { stopReason = 'topology_requires_user'; break }
    if (lastRepair.payload.unresolved.length && args.stopOnUnresolved !== false) { stopReason = 'unresolved_defects'; break }
    currentSpec = lastRepair.payload.spec
  }
  const report = { ok: true, name, iterations: history.length, history, stopReason,
    finalSpec: currentSpec, lastGenerate: lastGenerate?.output?.slice(-1200), lastRepair: lastRepair?.output?.slice(-1200) }
  const file = path.join(project, 'verify', 'optimize.json')
  await fsp.mkdir(path.dirname(file), { recursive: true })
  await fsp.writeFile(file, JSON.stringify(report, null, 2))
  const stopLabels = { max_iterations: '已达到最大轮次', generate_failed: '模型生成未成功', repair_failed: '修复方案生成未成功', no_parameter_change: '无需继续调整参数', topology_requires_user: '存在需要用户确认的结构问题', unresolved_defects: '仍有未解决缺陷' }
  const output = ['自动优化结束：' + (stopLabels[stopReason] || '已完成'),
    '迭代次数：' + history.length,
    ...history.map((item) => '第 ' + item.iteration + ' 轮：' + (item.ok ? '修改 ' + (item.changes?.length || 0) + ' 项' : item.error)),
    '注意：自动优化只做参数缩放；孔、轮廓与结构缺陷仍需用户确认。'].join('\n')
  return { ok: true, output, durationMs: Date.now() - started, report }
}

async function generate(args, ctx, config, pluginDir) {
  const started = Date.now()
  if (invalidDrawingFormats(args.formats2d)) return { ok: false, error: '工程图格式设置无效，请提供有效的格式列表。', output: '', durationMs: 0 }
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区，无法保存建模项目。', output: '', durationMs: Date.now() - started }
  if (ctx && ctx.permission === 'readonly') return { ok: false, error: '当前为只读权限，无法保存建模项目。', output: '', durationMs: Date.now() - started }
  const image = resolveInput(args.image, workspace)
  if (!image) return { ok: false, error: '找不到输入图片，请确认图片路径后重试。', output: '', durationMs: Date.now() - started }
  const name = safeName(args.name || '图片建模')
  const partSpecs = args.spec && Array.isArray(args.spec.part_specs) ? args.spec.part_specs : []
  let parts = Array.isArray(args.parts) ? args.parts : []
  if (parts.length === 0 && partSpecs.length) {
    try {
      parts = partSpecs.map((part) => ({ name: part.id || part.name, script: featureScript(part) }))
    } catch (error) {
      return { ok: false, error: '按特征生成模型未成功，请检查特征与尺寸后重试。', output: '', durationMs: Date.now() - started }
    }
  }
  if (parts.length === 0) return { ok: false, error: '缺少零件定义：请提供零件建模内容或零件特征清单。', output: '', durationMs: Date.now() - started }
  const names = new Set()
  for (const part of parts) {
    if (!part || typeof part.script !== 'string' || !part.script.trim() || part.script.length > MAX_SCRIPT) return { ok: false, error: '零件建模内容为空或过长，请精简后重试。', output: '', durationMs: Date.now() - started }
    const key = safeName(part.name).toLowerCase()
    if (names.has(key)) return { ok: false, error: '零件文件名重复，请使用不同的零件名称。' + key, output: '', durationMs: Date.now() - started }
    names.add(key)
  }
  if (partSpecs.length && (partSpecs.length !== parts.length ||
    partSpecs.some((part) => !names.has(safeName(part?.id || part?.name).toLowerCase())))) {
    return { ok: false, error: '建模内容与方案零件清单不一致，已停止不完整装配。', output: '', durationMs: Date.now() - started }
  }
  const python = resolvePython(config, loggerOf(ctx))
  if (!python) return { ok: false, error: '未找到可用的建模环境，请在插件设置中指定可用的建模环境后重试。', output: '', durationMs: Date.now() - started }
  const project = path.join(workspace, 'image-cad', name)
  await fsp.mkdir(path.join(project, 'source'), { recursive: true })
  await fsp.mkdir(path.join(project, 'scripts'), { recursive: true })
  await fsp.mkdir(path.join(project, '3d'), { recursive: true })
  await fsp.copyFile(image, path.join(project, 'source', path.basename(image)))
  const spec = args.spec && typeof args.spec === 'object' ? args.spec : {}
  const product = spec.product && typeof spec.product === 'object' ? spec.product : null
  const partType = String((product && (product.family || product.type)) || spec.part_type || '').trim()
  const confidence = String((product && product.confidence) || spec.confidence || '').toLowerCase()
  if (!partType) return { ok: false, error: '缺少零件类型：必须先识别零件类型，不能直接猜测结构。', output: '', durationMs: Date.now() - started }
  if (!['high', 'medium', 'low'].includes(confidence)) return { ok: false, error: '可信度必须为高、中、低之一。', output: '', durationMs: Date.now() - started }
  if (confidence !== 'high' && spec.confirmed !== true) {
    return { ok: false, error: '图片识别可信度不是高，必须先向用户确认零件类型和关键尺寸后再继续。禁止直接按猜测建模。', output: '', durationMs: Date.now() - started }
  }
  if (/hinge|合页|铰链/i.test(partType)) {
    const hinge = spec.hinge && typeof spec.hinge === 'object' ? spec.hinge : {}
    const required = ['hinge_type', 'leaf_length', 'leaf_width', 'leaf_thickness', 'pin_diameter', 'knuckle_count', 'hole_diameter', 'hole_spacing', 'hole_count']
    const missing = required.filter((key) => hinge[key] === undefined || hinge[key] === null || hinge[key] === '')
    if (missing.length) return { ok: false, error: '合页/铰链不能直接猜结构。请先确认类型、叶片长宽厚、销径、节数、孔径、孔距与孔数后再继续。', output: '', durationMs: Date.now() - started }
  }

  const dimensions = spec.dimensions
  if (!dimensions || (typeof dimensions !== 'object') || Array.isArray(dimensions) || Object.keys(dimensions).length === 0) {
    return { ok: false, error: '缺少关键尺寸：请先取得或明确估算尺寸，并让用户确认。', output: '', durationMs: Date.now() - started }
  }
  const specReport = validateImageSpec(spec)
  if (!specReport.ok) return { ok: false, error: '方案校验未通过：' + specReport.errors.join('；'), output: '', durationMs: Date.now() - started }

  await fsp.writeFile(path.join(project, 'spec.json'), JSON.stringify({ name, image: 'source/' + path.basename(image), spec, parts: parts.map((part) => part.name), createdAt: new Date().toISOString() }, null, 2))
  const requestParts = []
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index]
    const filename = safeName(part.name || ('零件' + (index + 1)))
    const partName = (filename.toLowerCase() === 'assembly' || filename === '装配体') ? '零件-装配体' : filename
    if (filename !== partName && names.has(partName)) return { ok: false, error: '零件文件名与装配输出冲突，请重命名。', output: '', durationMs: Date.now() - started }
    await fsp.writeFile(path.join(project, 'scripts', partName + '.py'), String(part.script))
    requestParts.push({ name: partName, script: String(part.script) })
  }
  const requestPath = path.join(project, 'build-request.json')
  await fsp.writeFile(requestPath, JSON.stringify({ outDir: path.join(project, '3d'), parts: requestParts }, null, 2))
  ctx?.onPhase?.('running', '构建 ' + parts.length + ' 个零件…')
  const timeout = Math.max(30, Math.min(900, Number(args.timeoutSeconds || (config && config.timeoutSeconds) || DEFAULT_TIMEOUT) || DEFAULT_TIMEOUT)) * 1000
  const build = await runProcess(python, [path.join(pluginDir, 'host', 'builder.py'), requestPath], timeout)
  const built = parseResult(build.stdout, BUILD_RESULT)
  if (built && built.checks && built.checks.valid === false) return { ok: false, error: '三维模型自检未通过（几何无效），已停止生成二维图纸。', output: '', durationMs: Date.now() - started }
  if (!built || !built.ok || !built.assembly) return { ok: false, error: '三维模型构建未成功：' + ((built && built.warnings && built.warnings.join('；')) || '请复核尺寸、特征与零件清单后重试。'), output: '', durationMs: Date.now() - started }
  const files = []
  for (const part of built.parts || []) { if (part.step) files.push(part.step); if (part.stl) files.push(part.stl) }
  files.push(built.assembly)
  const drawings = await projectImageStep({
    args, ctx, config, pluginDir, python, input: built.assembly, project, name, timeout, direct: false,
  })
  const drawingFiles = drawings.files
  const drawingMeta = drawings.meta
  built.warnings = [...(built.warnings || []), ...drawings.warnings]
  files.push(...drawingFiles)
  const verification = await verifyProject({ project: path.relative(workspace, project), spec, drawingFiles,
    drawingStatus: drawings.status }, ctx, config, pluginDir)
  for (const item of verification.deliverables || []) if (item && item.path) files.push(item.path)
  if (!verification.ok) (built.warnings || []).push('验收未通过，请查看《验收报告》并按提示复核。')
  let comparison = null
  if (fs.existsSync(path.join(project, 'analysis', 'analysis.json'))) {
    comparison = await compareHlr({ project: path.relative(workspace, project) }, ctx, config, pluginDir)
    for (const item of comparison.deliverables || []) if (item && item.path) files.push(item.path)
    if (comparison.report && comparison.report.rollback) (built.warnings || []).push('轮廓对比差异较大，请检查视图方向与轮廓是否匹配。')
  }
  let correspondence = null
  if (fs.existsSync(path.join(project, 'analysis', 'analysis.json'))) {
    correspondence = await correspondProject({ project: path.relative(workspace, project) }, ctx, config, pluginDir)
    for (const item of correspondence.deliverables || []) if (item && item.path) files.push(item.path)
    if (correspondence.report && correspondence.report.needsReview) (built.warnings || []).push('边缘对应存在差异，请复核模型轮廓与图纸线条。')
  }
  let defects = null
  if (correspondence?.report?.needsReview) {
    defects = await mapDefects({ project: path.relative(workspace, project) }, ctx, config, pluginDir)
    for (const item of defects.deliverables || []) if (item && item.path) files.push(item.path)
  }
  const confidenceLabels = { high: '高', medium: '中', low: '低' }
  const dimLabels = { x: '长', y: '宽', z: '高', length: '长', width: '宽', height: '高', thickness: '厚', diameter: '直径' }
  const dimensionText = Object.entries(dimensions || {})
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
    .map(([key, value]) => (dimLabels[key] || '尺寸') + ' ' + value + ' mm')
    .join('、') || '见方案说明'
  const checkText = built.checks && typeof built.checks === 'object'
    ? '几何有效性：' + (built.checks.valid ? '有效' : '无效') + '；实体数：' + String(built.checks.solids ?? '-') + '；体积：' + String(built.checks.volume ?? '-') + ' mm³'
    : '未返回几何检查结果'
  const reviewPath = path.join(project, '审查说明.md')
  await fsp.writeFile(reviewPath, [
    '# 图片转 CAD — 重建说明', '', '来源图片：source/' + path.basename(image), '',
    '## 方案摘要',
    '- 产品类型：' + (partType || '未识别'),
    '- 识别可信度：' + (confidenceLabels[confidence] || '待确认'),
    '- 关键尺寸：' + dimensionText,
    '- 零件数量：' + parts.length,
    '', '## 成果文件', ...files.map((file) => '- ' + path.relative(project, file)), '',
    '## 待人工确认', ...(Array.isArray(spec.unknowns) && spec.unknowns.length ? spec.unknowns.map((item) => '- ' + item) : ['- 尺寸、孔深与隐藏结构']), '',
    '图片推断参数必须经过工程审核；二维图纸是三维重建的中间依据。',
    '', '## 验收', verification.output || '未执行',
    '', '## 轮廓对比', comparison?.output || '未执行',
    '', '## 边缘对应', correspondence?.output || '未执行',
    '', '## 缺陷分类', defects?.output || '未执行',
  ].join('\n'))
  files.push(reviewPath)
  const output = [
    '图片转 CAD 已完成。', '',
    '三维模型：', ...files.filter((file) => /\.(step|stl)$/i.test(file)).map((file) => '- ' + path.relative(workspace, file)), '',
    '二维图纸：', ...drawingFiles.map((file) => '- ' + path.relative(workspace, file)), '',
    '项目目录：' + path.relative(workspace, project), '',
    '几何检查：' + checkText, '',
    '验收结果：' + (verification.ok ? '通过' : '未通过'),
    ...(verification.output ? ['', verification.output] : []),
    ...(comparison ? ['', '轮廓对比：', comparison.output] : []),
    ...(correspondence ? ['', '边缘对应：', correspondence.output] : []),
    ...(defects ? ['', '缺陷分类：', defects.output] : []),
    '', '提醒：', ...((built.warnings || []).length ? built.warnings.map((warning) => '- ' + warning) : ['- 无']),
  ].join('\n')
  const error = drawings.status !== 'ready' ? '三维已生成，二维图纸不完整。请检查转换插件和出图参数。'
    : !verification.ok ? '装配校验未通过，请复核尺寸和实体。' : ''
  return {
    ok: !error, error: error || undefined,
    output: error ? error + '\n' + output : output, durationMs: Date.now() - started,
    payload: { parts: built.parts, checks: built.checks, drawings, drawingMeta, warnings: built.warnings,
      verification: verification.report, needsReview: Boolean(error || built.warnings.length || correspondence?.report?.needsReview) },
    deliverables: files.map(deliverable).filter(Boolean),
  }
}

function registerTools(ctx, config, pluginDir) {
  const tools = ctx && ctx.tools ? ctx.tools : null
  if (!tools) return () => undefined
  const disposes = []
  disposes.push(tools.register({
    definition: {
      name: TOOL_OPTIMIZE,
      description: '自动闭环优化：生成 → 验收、轮廓对比、边缘对应与缺陷整理 → 参数修复 → 重新生成，最多 3 轮。只自动做参数缩放，孔、轮廓或结构缺陷会停止并交给用户确认。',
      parameters: { type: 'object', properties: { name: { type: 'string', description: '项目名称，请使用中文命名' }, image: { type: 'string' }, spec: { type: 'object' }, maxIterations: { type: 'number' }, stopOnUnresolved: { type: 'boolean' }, formats2d: { type: 'array', items: { type: 'string' } }, paper: { type: 'string' } }, required: ['name'], additionalProperties: false },
    },
    run: (args, runCtx) => optimizeProject(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_REPAIR,
      description: '参数级修复方案：根据边缘对应与缺陷结果对方案做保守参数调整（目前只做比例缩放），生成修复后的方案。结构增删不自动执行。',
      parameters: { type: 'object', properties: { project: { type: 'string' }, spec: { type: 'object' }, correspondence: { type: 'string' }, defects: { type: 'string' }, outDir: { type: 'string' } }, additionalProperties: false },
    },
    run: (args, runCtx) => repairProject(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_DEFECTS,
      description: '把边缘对应结果分类为特征缺陷：孔或圆缺失、轮廓缺失、多余边，并给出修复建议。结构修改不自动执行，必须用户确认。',
      parameters: { type: 'object', properties: { project: { type: 'string' }, analysis: { type: 'string' }, correspondence: { type: 'string' }, outDir: { type: 'string' } }, additionalProperties: false },
    },
    run: (args, runCtx) => mapDefects(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_CORRESPOND,
      description: '逐条边缘对应：源线框线段与模型投影线段按位置、角度、长度匹配，统计匹配、缺失、多余与比例差，并给出修复建议。',
      parameters: { type: 'object', properties: { project: { type: 'string' }, assembly: { type: 'string' }, analysis: { type: 'string' }, outDir: { type: 'string' } }, additionalProperties: false },
    },
    run: (args, runCtx) => correspondProject(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_COMPARE,
      description: '把生成模型的多视图投影与源线框或分析图对比：平均边线偏差、轮廓重合度与尺寸误差，判断是否需要回退。需要先有分析结果与装配模型。',
      parameters: { type: 'object', properties: { project: { type: 'string' }, assembly: { type: 'string' }, analysis: { type: 'string' }, outDir: { type: 'string' }, chamferThreshold: { type: 'number' }, iouThreshold: { type: 'number' } }, additionalProperties: false },
    },
    run: (args, runCtx) => compareHlr(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_SKETCH_FEATURES,
      description: '从图片线框分析结果中提取板件外形、圆角、圆孔、窗口和旋转长圆槽，生成参数化特征。给出原图每像素毫米数或已知宽高并确认板厚。未标定或使用默认厚度的结果仅供预览。会对圆做像素级校验（半径上限、圆周边缘支撑、同心去重），过滤尺寸线或引线造成的假孔。可用侧视图推断厚度，显式板厚优先。生成的特征供图片转三维建模使用。',
      parameters: { type: 'object', properties: {
        project: { type: 'string' },
        analysis: { type: 'string' },
        partName: { type: 'string', description: '零件名称，请使用中文命名；未填写时默认「零件」' },
        widthMm: { type: 'number' },
        heightMm: { type: 'number' },
        mmPerPixel: { type: 'number' },
        thickness: { type: 'number', description: '显式厚度 mm；不传时若有侧视图则从侧视图推断，否则默认 3 mm 并告警' },
        viewIndex: { type: 'number', description: '主视图在分析结果中的序号（默认 0）' },
        sideViewIndex: { type: 'number', description: '侧视图在分析结果中的序号（多视图厚度推断）' },
        sideAnalysis: { type: 'string', description: '侧视图所在的另一份分析结果文件（与 sideViewIndex 二选一）' },
        sideKnownWidthMm: { type: 'number', description: '侧视图轮廓对应的已知实际宽度 mm（默认按主视图已知宽度比例匹配）' },
        outDir: { type: 'string' },
      }, additionalProperties: false },
    },
    run: (args, runCtx) => sketchFeatures(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_VERIFY,
      description: '验收图片转 CAD 项目：检查装配模型的几何有效性、实体数、体积、外形尺寸、方案尺寸误差、二维图纸文件和零件数，输出中文《验收报告.md》；不通过时报告具体误差。',
      parameters: { type: 'object', properties: { project: { type: 'string' }, assembly: { type: 'string' }, drawingDir: { type: 'string' }, spec: { type: 'object' }, outDir: { type: 'string' } }, additionalProperties: false },
    },
    run: (args, runCtx) => verifyProject(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_OCR,
      description: '图片文字识别（优先使用系统文字识别，失败时使用备用识别）：输出文字、位置与尺寸候选（长度/直径/半径/角度/螺纹）。像素不是毫米，输出只作为尺寸候选；识别不可用时明确说明并给出安装指引，不伪造图上文字或尺寸。',
      parameters: { type: 'object', properties: {
        image: { type: 'string', description: '图片路径（工作区相对或绝对只读）。' },
          name: { type: 'string', description: '识别项目名称（默认取图片名，建议使用中文）。' },
      }, required: ['image'], additionalProperties: false },
    },
    run: (args, runCtx) => runOcrTool(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_TO_3D,
      description: '单视图板件截图或扫描图重建。输出 1∶1 毫米轮廓图、三维模型、网格、原图叠图和复核报告。安装图纸转换插件时另出带尺寸的六视图。必须指定毫米校准和板厚或已校准侧视图。开口按贯通假设处理，需核对深度和公差。矢量图纸请优先使用图纸重建工具。',
      parameters: { type: 'object', properties: {
        image: { type: 'string', description: '主视图图片（清晰的线稿/截图；照片无法保证尺寸）。' },
        calibration: { type: 'object', description: '显式毫米校准，四选一：{mode:"explicit",mmPerPixel:0.1} / {mode:"dpi",dpi:300} / {mode:"user",knownMm:100,knownPx:1000} / {mode:"ocr",knownMm:100,dimensionText:"100",knownPx:1000}。' },
        thickness: { type: 'number', description: '板厚 mm；不传时需 sideImage + sideMmPerPixel 从侧视图推断。' },
        sideImage: { type: 'string', description: '可选侧视图图片（多视图厚度融合）。' },
        sideMmPerPixel: { type: 'number', description: '侧视图自己的 mm/px 校准（与 sideImage 成对出现）。' },
        includeDrawings: { type: 'boolean', default: true, description: '同时生成六视图工程图，需安装图纸转换插件。' },
        formats2d: { type: 'array', items: { type: 'string', enum: ['pdf', 'dxf', 'svg', 'png'] } },
        projection: { type: 'string', enum: ['first', 'third'], default: 'first' },
        paper: { type: 'string', enum: ['auto', 'A4', 'A3', 'A2', 'A1', 'A0'] },
        title: { type: 'string' },
        drawingNumber: { type: 'string' },
        threshold: { type: 'number', description: '可选二值化阈值 0-255（默认 Otsu）。' },
        name: { type: 'string', description: '输出文件主文件名，请使用中文命名；未填写时默认取图片名。' },
      }, required: ['image', 'calibration'], additionalProperties: false },
    },
    run: (args, runCtx) => imageTo3d(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: TOOL_ANALYZE,
      description: '图片线框与二维结构提取。对单张或多张图片提取线段、圆与闭合轮廓，输出中文命名的线框轮廓图（视图1-线框轮廓.svg / .dxf）和边缘叠加图，并记录视图分析数据。它是几何提取，不是 CAD 猜测；像素尺寸不是毫米，必须继续做尺寸、视图与装配核验。',
      parameters: {
        type: 'object',
        properties: {
          image: { type: 'string', description: '单张图片' },
          images: { type: 'array', items: { type: 'string' }, description: '多视图图片' },
          name: { type: 'string', description: '分析项目名称，建议使用中文' },
          removeText: { type: 'boolean', description: '尝试去除/忽略文字（当前无 OCR 时仅影响分析标记）' },
          timeoutSeconds: { type: 'number' },
        },
        additionalProperties: false,
      },
    },
    run: (args, runCtx) => analyzeImages(args || {}, runCtx, config, pluginDir),
  }))
  disposes.push(tools.register({
    definition: {
      name: 'image_cad_validate',
      description: '校验图片 CAD 的产品级/零件级/装配级结构：product、part_specs、assembly、mates、尺寸来源和置信度。生成 3D 前必须先通过；失败时返回具体缺失项。',
      parameters: { type: 'object', properties: { spec: { type: 'object' } }, required: ['spec'], additionalProperties: false },
    },
    run: (args) => {
      const report = validateImageSpec(args && args.spec)
      const lines = [
        report.ok ? '方案校验通过。' : '方案校验未通过：',
        ...report.errors.map((item) => '- ' + item),
        ...(report.warnings.length ? ['提醒：', ...report.warnings.map((item) => '- ' + item)] : []),
      ]
      return { ok: report.ok, durationMs: 0, output: lines.join('\n'), error: report.ok ? undefined : report.errors.join('；') }
    },
  }))
  const catalog = tools.register({
    definition: {
      name: 'image_cad_catalog',
      description: '图片转 CAD 的标准零件识别目录。先调用它，确认零件属于哪一类、需要哪些参数，再填写 spec；不要凭一张渲染图直接发明结构。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
    run: () => ({
      ok: true,
      durationMs: 0,
      output: [
        '标准零件识别目录（必须选择或说明“不属于标准件”）：',
        '',
        '合页 / 铰链：需要 类型（普通/脱卸/隐藏式）、片数、叶片长宽厚、销径、节数、孔径、孔距、孔数、是否沉头/键孔、开启角。',
        '支架 / 角码：需要 长宽厚、折弯边、孔径、孔位、折弯半径、材料。',
        '法兰 / 轴承座：需要 外径、内径、厚度、螺栓孔分布圆、孔数、孔径、凸台/止口。',
        '轴 / 销：需要 总长、各段直径与长度、倒角、键槽、螺纹、材料。',
        '齿轮 / 带轮：需要 模数/齿数、压力角、齿宽、轴孔、键槽、轮毂。',
        '板材 / 支架类：需要 长宽厚、轮廓、孔位、折弯、圆角。',
        '',
        '如果无法可靠分类：先 ask_user_question 问“这是什么零件/标准规格”，不要直接建模。',
        'spec 必填：part_type、confidence（high/medium/low）、dimensions、unknowns；非 high 必须用户确认后 confirmed=true。',
      ].join('\n'),
    }),
  })
  disposes.push(catalog)
  const main = tools.register({
    definition: {
      name: TOOL,
      description: '图片转三维/二维独立流程：先读取图片并整理结构化方案（尺寸、特征、未知项、可信度），为每个零件准备建模内容（最终模型为实体），本工具生成三维模型并合并装配，再调用图纸转换插件生成完整六视图和每个零件二维图纸。最后展示全部文件并让用户审核二维图纸。',
      parameters: {
        type: 'object',
        properties: {
          image: { type: 'string' },
          name: { type: 'string', description: '项目名称，请使用中文命名' },
          spec: { type: 'object' },
          parts: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, script: { type: 'string' } }, required: ['name', 'script'] } },
          formats2d: { type: 'array', items: { type: 'string' } },
          projection: { type: 'string', enum: ['first', 'third'], default: 'first' },
          sheet: { type: 'string' }, paper: { type: 'string' }, title: { type: 'string' }, drawingNumber: { type: 'string' }, timeoutSeconds: { type: 'number' },
        },
        required: ['image', 'name'], additionalProperties: false,
      },
    },
    run: (args, runCtx) => generate(args || {}, runCtx, config, pluginDir),
  })
  disposes.push(main)
  return () => { disposes.forEach((dispose) => { try { dispose() } catch {} }) }
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const logger = loggerOf(ctx)
  const pluginDir = ctx && typeof ctx.dir === 'string' ? ctx.dir : '.'
  const dispose = registerTools(ctx, settings, pluginDir)
  logger.info('图片转 3D/2D 插件已激活', { dir: pluginDir })
  return () => { try { dispose() } catch {} }
}
export default { apply }
