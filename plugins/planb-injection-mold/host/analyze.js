/**
 * 产品输入分析。
 *
 * 几何、图纸与网格一律交给 Python 子进程（cadquery/OCP/ezdxf），宿主只做路径编排、
 * 数据规范化与 DFM 风险判定：不在 Node 里假装能读 STEP，也不把 Python 的绝对路径
 * 直接漏给报告。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'

export const SUPPORTED_FORMATS = ['step', 'stp', 'iges', 'igs', 'stl', 'dxf', 'dwg', 'pdf']

const ANALYSIS_SCHEMA = 'planb-mold/product/v1'
const MESH_SCHEMA = 'planb-mold/mesh/v1'
const THREE_D_FORMATS = new Set(['step', 'stp', 'iges', 'igs', 'stl'])
const DEFAULT_MATERIAL_LIMITS = { minWallMm: 1.2, maxWallMm: 4.0, minDraftDeg: 1.0 }
const FEATURE_KEYS = ['hole', 'pocket', 'step', 'passage', 'chamfer', 'fillet']
const RISK_SEVERITIES = ['high', 'medium', 'low']

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundNumber(value, digits = 3) {
  return Math.round(finiteNumber(value) * 10 ** digits) / 10 ** digits
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function workspaceRelative(workspace, file) {
  if (!workspace || !file) return file
  const absolute = path.resolve(file)
  if (!isInside(workspace, absolute)) return absolute
  return path.relative(workspace, absolute).split(path.sep).join('/')
}

function pluginRootOf(env) {
  const configured = env && typeof env.pluginDir === 'string' ? env.pluginDir.trim() : ''
  if (configured) return path.resolve(configured)
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
}

function sanitizeName(value, fallback = 'product') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, 64)
  return cleaned || fallback
}

function normalizeMaterialId(value) {
  const text = String(value || '').trim()
  return text ? text.toUpperCase().replace(/\s+/g, '') : ''
}

function normalizeAxis(value) {
  const axis = Array.isArray(value) ? value.slice(0, 3).map((item) => finiteNumber(item)) : [0, 0, 1]
  while (axis.length < 3) axis.push(0)
  const length = Math.hypot(axis[0], axis[1], axis[2])
  if (!length || !Number.isFinite(length)) return [0, 0, 1]
  return axis.map((component) => roundNumber(component / length, 6))
}

function normalizeHole(hole, index) {
  const item = hole && typeof hole === 'object' ? hole : {}
  const axis = normalizeAxis(item.axis)
  return {
    id: String(item.id || 'H' + String(index + 1)),
    diameterMm: roundNumber(item.diameterMm, 3),
    depthMm: roundNumber(item.depthMm, 3),
    through: Boolean(item.through),
    axis,
    xMm: roundNumber(item.xMm, 2),
    yMm: roundNumber(item.yMm, 2),
    zMm: roundNumber(item.zMm, 2),
    mode: item.mode === 'side' || Math.abs(axis[2]) < 0.9 ? 'side' : 'z',
  }
}

function normalizeUndercut(undercut, index) {
  const item = undercut && typeof undercut === 'object' ? undercut : {}
  const kind = ['side-hole', 'side-opening', 'boss'].includes(item.kind) ? item.kind : 'side-opening'
  return {
    id: String(item.id || 'U' + String(index + 1)),
    kind,
    axis: normalizeAxis(item.axis),
    sizeMm: roundNumber(item.sizeMm, 3),
    ...(item.holeId ? { holeId: String(item.holeId), holeIds: (item.holeIds || []).map(String) } : {}),
    note: String(item.note || ''),
  }
}

function normalizeDrawing(drawing) {
  if (!drawing || typeof drawing !== 'object') return null
  const sheet = drawing.sheet && typeof drawing.sheet === 'object' ? drawing.sheet : {}
  const outline = Array.isArray(drawing.outline)
    ? drawing.outline
      .filter((point) => Array.isArray(point) && point.length >= 2)
      .map((point) => [roundNumber(point[0], 3), roundNumber(point[1], 3)])
    : []
  const holes = Array.isArray(drawing.holes)
    ? drawing.holes.map((hole) => ({
      xMm: roundNumber(hole && hole.xMm, 3),
      yMm: roundNumber(hole && hole.yMm, 3),
      diameterMm: roundNumber(hole && hole.diameterMm, 3),
    }))
    : []
  const texts = Array.isArray(drawing.texts)
    ? drawing.texts.filter((text) => typeof text === 'string' && text.trim() !== '').slice(0, 60)
    : []
  return {
    sheet: {
      widthMm: roundNumber(sheet.widthMm, 2),
      heightMm: roundNumber(sheet.heightMm, 2),
      scale: roundNumber(sheet.scale, 3) || 1,
    },
    outline,
    holes,
    thicknessMm: drawing.thicknessMm == null ? null : roundNumber(drawing.thicknessMm, 3),
    title: String(drawing.title || ''),
    texts,
  }
}

/**
 * 把 Python 返回的分析补成完整契约结构：缺字段给默认值，绝不把 undefined 漏给前端
 */
function normalizeAnalysis(rawAnalysis, context) {
  const raw = rawAnalysis && typeof rawAnalysis === 'object' ? rawAnalysis : {}
  const rawSource = raw.source && typeof raw.source === 'object' ? raw.source : {}
  const rawProduct = raw.product && typeof raw.product === 'object' ? raw.product : {}
  const base = THREE_D_FORMATS.has(context.ext) ? '3d' : '2d'
  const bbox = rawProduct.bboxMm && typeof rawProduct.bboxMm === 'object' ? rawProduct.bboxMm : {}
  const wall = rawProduct.wallThicknessMm && typeof rawProduct.wallThicknessMm === 'object' ? rawProduct.wallThicknessMm : {}
  const draft = rawProduct.draftDeg && typeof rawProduct.draftDeg === 'object' ? rawProduct.draftDeg : {}
  const rawGeometry = rawProduct.geometry && typeof rawProduct.geometry === 'object' ? rawProduct.geometry : {}
  const surfaceTypes = rawGeometry.surfaceTypes && typeof rawGeometry.surfaceTypes === 'object'
    ? Object.fromEntries(Object.entries(rawGeometry.surfaceTypes)
      .filter(([key, value]) => typeof key === 'string' && Number.isFinite(Number(value)))
      .map(([key, value]) => [key, Math.max(0, Math.round(Number(value)))]))
    : {}
  const features = {}
  for (const key of FEATURE_KEYS) {
    features[key] = Math.max(0, Math.round(finiteNumber(rawProduct.features && rawProduct.features[key])))
  }
  const holes = Array.isArray(rawProduct.holes) ? rawProduct.holes.map(normalizeHole) : []
  const undercuts = Array.isArray(rawProduct.undercuts) ? rawProduct.undercuts.map(normalizeUndercut) : []
  const wallMethod = wall.method === '2v/s' ? '2v/s' : 'ray-sample'
  const thicknessHint = rawProduct.thicknessHintMm == null ? null : roundNumber(rawProduct.thicknessHintMm, 3)
  return {
    schema: ANALYSIS_SCHEMA,
    source: {
      file: workspaceRelative(context.workspace, context.sourcePath),
      format: context.ext,
      name: String(rawSource.name || context.name),
      base,
      pythonUsed: true,
      warnings: [],
    },
    product: {
      openShell: rawProduct.openShell || null,
      bboxMm: {
        x: roundNumber(bbox.x, 2),
        y: roundNumber(bbox.y, 2),
        z: roundNumber(bbox.z, 2),
      },
      volumeMm3: roundNumber(rawProduct.volumeMm3, 1),
      surfaceAreaMm2: roundNumber(rawProduct.surfaceAreaMm2, 1),
      weightG: roundNumber(rawProduct.weightG, 1),
      projectedAreaMm2: roundNumber(rawProduct.projectedAreaMm2, 1),
      solidCount: Math.max(0, Math.round(finiteNumber(rawProduct.solidCount, 1))),
      faceCount: Math.max(0, Math.round(finiteNumber(rawProduct.faceCount))),
      wallThicknessMm: {
        min: roundNumber(wall.min, 3),
        mean: roundNumber(wall.mean, 3),
        method: wallMethod,
      },
      draftDeg: {
        min: roundNumber(draft.min, 2),
        mean: roundNumber(draft.mean, 2),
        weightedMean: roundNumber(draft.weightedMean, 2),
      },
      holes,
      undercuts,
      features,
      geometry: rawGeometry.representation === 'BREP' ? {
        representation: 'BREP',
        originMm: Array.isArray(rawGeometry.originMm) ? rawGeometry.originMm.map(x => roundNumber(x, 6)) : null,
        sourceFaceCount: Math.max(0, Math.round(finiteNumber(rawGeometry.sourceFaceCount, rawProduct.faceCount))),
        sourceEdgeCount: Math.max(0, Math.round(finiteNumber(rawGeometry.sourceEdgeCount))),
        faceCount: Math.max(0, Math.round(finiteNumber(rawGeometry.faceCount, rawProduct.faceCount))),
        edgeCount: Math.max(0, Math.round(finiteNumber(rawGeometry.edgeCount))),
        surfaceTypes,
        featureInstanceCount: Math.max(0, Math.round(finiteNumber(rawGeometry.featureInstanceCount))),
        healingAccepted: rawGeometry.healingAccepted !== false,
        volumeDeltaPct: roundNumber(rawGeometry.volumeDeltaPct, 4),
      } : null,
      materialHint: rawProduct.materialHint ? normalizeMaterialId(rawProduct.materialHint) : null,
      thicknessHintMm: thicknessHint && thicknessHint > 0 ? thicknessHint : null,
    },
    drawing: normalizeDrawing(raw.drawing),
    productMeshPath: null,
    productStepPath: null,
    risks: [],
    notes: Array.isArray(raw.notes) ? raw.notes.filter((note) => typeof note === 'string' && note.trim() !== '') : [],
  }
}

/**
 * 材料目录可能尚未加载（其它模块并行开发），失败时退回通用塑料阈值
 */
async function loadPlasticInfo(materialId) {
  const id = String(materialId || '').trim()
  if (!id) return null
  try {
    const catalog = await import('./catalog.js')
    if (!catalog || typeof catalog.getPlastic !== 'function') return null
    const entry = catalog.getPlastic(id)
    return entry && typeof entry === 'object' ? entry : null
  } catch {
    return null
  }
}

function materialLimitsOf(plastic) {
  return {
    minWallMm: clampNumber(plastic && plastic.minWallMm, 0.2, 10, DEFAULT_MATERIAL_LIMITS.minWallMm),
    maxWallMm: clampNumber(plastic && plastic.maxWallMm, 0.5, 30, DEFAULT_MATERIAL_LIMITS.maxWallMm),
    minDraftDeg: clampNumber(plastic && plastic.minDraftDeg, 0, 10, DEFAULT_MATERIAL_LIMITS.minDraftDeg),
  }
}

/**
 * DFM 风险：只根据真实度量给出可执行结论，数据不足时宁可少报
 */
function buildRisks(analysis, plastic) {
  const risks = []
  const limits = materialLimitsOf(plastic)
  const product = analysis.product
  const base = analysis.source.base
  const materialName = (plastic && plastic.name) || product.materialHint || '通用塑料'
  const push = (risk) => {
    if (risks.length < 6 && RISK_SEVERITIES.includes(risk.severity)) risks.push(risk)
  }
  if (base === '3d') {
    const draftMin = product.draftDeg.min
    const draftMean = product.draftDeg.mean
    if (draftMean < limits.minDraftDeg - 0.2 || draftMin < limits.minDraftDeg - 0.05) {
      const tallPart = product.bboxMm.z >= 5
      push({
        severity: draftMean < 0.3 && tallPart ? 'high' : 'medium',
        code: 'draft-low',
        title: '拔模角不足',
        detail: '实测最小 ' + draftMin + '°、面积加权平均 ' + draftMean + '°，' + materialName
          + ' 建议不低于 ' + limits.minDraftDeg + '°；竖直面在顶出时容易拉伤',
        suggestion: '补 1–2° 拔模，纹理面与外表面按 1.5–3° 加放；深腔优先加在型芯侧',
      })
    }
    const wallMin = product.wallThicknessMm.min
    const wallMean = product.wallThicknessMm.mean
    if (wallMean > 0 && wallMean < limits.minWallMm) {
      push({
        severity: wallMean < limits.minWallMm * 0.7 ? 'high' : 'medium',
        code: 'wall-thin',
        title: '壁厚偏薄',
        detail: '实测最小壁厚 ' + wallMin + ' mm、平均 ' + wallMean + ' mm，低于 ' + materialName
          + ' 推荐最小 ' + limits.minWallMm + ' mm；短射与变形风险高',
        suggestion: '加厚到 ' + limits.minWallMm + ' mm 以上，或改用流动性更好的材料/提高模温',
      })
    } else if (wallMean > limits.maxWallMm) {
      push({
        severity: 'low',
        code: 'wall-thick',
        title: '壁厚偏厚',
        detail: '平均壁厚 ' + wallMean + ' mm 高于 ' + limits.maxWallMm + ' mm，厚壁处易缩痕与冷却不均',
        suggestion: '掏空厚壁或加筋减胶，保持壁厚均匀',
      })
    }
    if (product.undercuts.length) {
      const sideHoles = product.undercuts.filter((item) => item.kind === 'side-hole')
      push({
        severity: sideHoles.length ? 'high' : 'medium',
        code: 'undercut',
        title: '存在侧向倒扣',
        detail: '识别到 ' + product.undercuts.length + ' 处倒扣（侧向孔 ' + sideHoles.length + ' 处），'
          + '脱模方向不能直接抽出',
        suggestion: '确认滑块/斜顶方案与分型线；侧向孔建议留 10 mm 以上滑块行程，并核对夹线与干涉',
      })
    }
    for (const hole of product.holes) {
      if (hole.mode !== 'z' || hole.diameterMm <= 0.2) continue
      const ratio = hole.depthMm / hole.diameterMm
      if (ratio > 5) {
        push({
          severity: 'high',
          code: 'deep-hole',
          title: '深孔成型困难',
          detail: '孔 ' + hole.id + ' Φ' + hole.diameterMm + ' mm、深 ' + hole.depthMm + ' mm，深径比 '
            + roundNumber(ratio, 1) + '，细长型芯易断',
          suggestion: '缩短孔深或加大孔径；确需长型芯时用铍铜/分型镶件并增加支撑',
        })
        break
      }
    }
  } else {
    push({
      severity: 'low',
      code: '2d-assumption',
      title: '二维图纸按板件近似',
      detail: '输入只有二维图纸，产品按外轮廓 + 圆孔拉伸成板件；台阶、凸台、侧面特征与真实拔模不在模型内',
      suggestion: '有三维模型时优先用三维输入；按二维图纸出的模具方案需与结构工程师复核',
    })
    if (analysis.drawing && analysis.drawing.thicknessMm) {
      const thickness = analysis.drawing.thicknessMm
      if (thickness < 0.8) {
        push({
          severity: 'medium',
          code: 'thin-plate',
          title: '板厚偏薄',
          detail: '图纸板厚 ' + thickness + ' mm 偏薄，注塑时易翘曲',
          suggestion: '确认板厚来源；薄板建议降低注射压力、加大浇口并优化冷却',
        })
      }
    }
  }
  return risks
}

function formatNumber(value, digits = 1) {
  const number = finiteNumber(value)
  return String(roundNumber(number, digits))
}

function markdownTable(headers, rows) {
  const lines = ['| ' + headers.join(' | ') + ' |', '| ' + headers.map(() => '---').join(' | ') + ' |']
  for (const row of rows) lines.push('| ' + row.join(' | ') + ' |')
  return lines.join('\n')
}
export function geometryRows(geometry) {
  if (geometry?.representation !== 'BREP') return []
  const labels = { plane: '平面', cylinder: '圆柱面', cone: '锥面', torus: '环面', sphere: '球面',
    bspline: '样条曲面', bezier: '贝塞尔曲面', other: '其他曲面' }
  const summary = Object.entries(geometry.surfaceTypes || {}).filter(([, count]) => count > 0)
    .map(([key, count]) => (labels[key] || '其他曲面') + ' ' + count).join(' · ')
  return [
    ['原始实体', geometry.sourceFaceCount + ' 面，' + geometry.sourceEdgeCount + ' 条边'],
    ['分析用几何', geometry.faceCount + ' 面，' + geometry.edgeCount + ' 条边，识别 ' + geometry.featureInstanceCount + ' 组特征'],
    ['分析用曲面分类', summary],
  ]
}

function buildInputReportMarkdown({ name, analysis, risks, files, warnings }) {
  const product = analysis.product
  const source = analysis.source
  const wallMethods = { 'ray-sample': '壁厚分布抽样', '2v/s': '体积/面积估算', extrusion: '按板厚拉伸' }
  const severityText = { high: '高', medium: '中', low: '低' }
  const undercutKinds = { 'side-hole': '侧向孔', boss: '横向凸台', 'side-opening': '侧向开口' }
  const lines = []
  lines.push('# 产品输入分析 · ' + name)
  lines.push('')
  lines.push('## 输入')
  lines.push('')
  lines.push(markdownTable(['项目', '内容'], [
    ['文件', source.file],
    ['输入类型', source.base === '3d' ? '三维模型' : '二维图纸'],
    ['解析方式', source.base === '3d' ? '按实体或网格几何直接分析' : '按主视图轮廓拉伸近似'],
    ['长度单位', 'mm'],
  ]))
  lines.push('')
  lines.push('## 产品参数')
  lines.push('')
  const bbox = product.bboxMm
  lines.push(markdownTable(['指标', '数值'], [
    ['外形尺寸', formatNumber(bbox.x, 2) + ' × ' + formatNumber(bbox.y, 2) + ' × ' + formatNumber(bbox.z, 2) + ' mm'],
    ['体积', formatNumber(product.volumeMm3, 1) + ' mm³（' + formatNumber(product.volumeMm3 / 1000, 2) + ' cm³）'],
    ['重量', formatNumber(product.weightG, 1) + ' g'],
    ['表面积', formatNumber(product.surfaceAreaMm2, 1) + ' mm²'],
    ['投影面积', formatNumber(product.projectedAreaMm2, 1) + ' mm²（' + formatNumber(product.projectedAreaMm2 / 100, 2) + ' cm²）'],
    ['壁厚', formatNumber(product.wallThicknessMm.min, 2) + ' ~ ' + formatNumber(product.wallThicknessMm.mean, 2)
      + ' mm（' + (wallMethods[product.wallThicknessMm.method] || '采样估算') + '）'],
    ['拔模角', '最小 ' + formatNumber(product.draftDeg.min, 1) + '° / 平均 ' + formatNumber(product.draftDeg.mean, 1)
      + '° / 加权 ' + formatNumber(product.draftDeg.weightedMean, 1) + '°'],
    ['实体数 / 面数', String(product.solidCount) + ' / ' + String(product.faceCount)],
    ...geometryRows(product.geometry),
    ['材料提示', product.materialHint || '未识别'],
    ['厚度提示', product.thicknessHintMm == null ? '未识别' : formatNumber(product.thicknessHintMm, 2) + ' mm'],
  ]))
  lines.push('')
  if (product.holes.length) {
    lines.push('## 孔清单')
    lines.push('')
    lines.push(markdownTable(['编号', '孔径 mm', '深度 mm', '通孔', '方向', '位置 mm'], product.holes.map((hole) => [
      hole.id,
      formatNumber(hole.diameterMm, 2),
      formatNumber(hole.depthMm, 2),
      hole.through ? '是' : '否',
      hole.mode === 'z' ? '+Z' : '侧向',
      '(' + formatNumber(hole.xMm, 2) + ', ' + formatNumber(hole.yMm, 2) + ', ' + formatNumber(hole.zMm, 2) + ')',
    ])))
    lines.push('')
  }
  if (product.undercuts.length) {
    lines.push('## 倒扣')
    lines.push('')
    lines.push(markdownTable(['编号', '类型', '尺寸 mm', '说明'], product.undercuts.map((item) => [
      item.id,
      undercutKinds[item.kind] || item.kind,
      formatNumber(item.sizeMm, 2),
      item.note,
    ])))
    lines.push('')
  }
  if (analysis.drawing) {
    lines.push('## 图纸信息')
    lines.push('')
    lines.push(markdownTable(['项目', '内容'], [
      ['主视图尺寸', formatNumber(analysis.drawing.sheet.widthMm, 1) + ' × ' + formatNumber(analysis.drawing.sheet.heightMm, 1) + ' mm'],
      ['图纸比例', '1:' + formatNumber(analysis.drawing.sheet.scale, 2)],
      ['板厚', analysis.drawing.thicknessMm == null ? '未解析' : formatNumber(analysis.drawing.thicknessMm, 2) + ' mm'],
      ['标题', analysis.drawing.title || '未识别'],
      ['轮廓点 / 圆孔', String(analysis.drawing.outline.length) + ' / ' + String(analysis.drawing.holes.length)],
    ]))
    lines.push('')
  }
  lines.push('## DFM 风险')
  lines.push('')
  if (risks.length) {
    lines.push(markdownTable(['等级', '风险', '说明', '建议'], risks.map((risk) => [
      severityText[risk.severity] || '中',
      risk.title,
      risk.detail,
      risk.suggestion,
    ])))
  } else {
    lines.push('未发现需要特别提示的 DFM 风险（仍以人工评审为准）。')
  }
  lines.push('')
  if (analysis.notes.length) {
    lines.push('## 分析说明')
    lines.push('')
    for (const note of analysis.notes) lines.push('- ' + note)
    lines.push('')
  }
  if (warnings.length) {
    lines.push('## 警告')
    lines.push('')
    for (const warning of warnings) lines.push('- ' + warning)
    lines.push('')
  }
  return lines.join('\n')
}

function resolvePathField(value, baseDir) {
  if (typeof value !== 'string' || value.trim() === '') return null
  return path.isAbsolute(value) ? value : path.resolve(baseDir, value)
}

function validateMeshFile(meshPath, warnings) {
  if (!meshPath || !fs.existsSync(meshPath)) {
    warnings.push('未生成产品预览网格，三维预览可能缺失产品实体')
    return null
  }
  try {
    const mesh = JSON.parse(fs.readFileSync(meshPath, 'utf8'))
    if (!mesh || mesh.schema !== MESH_SCHEMA || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.indices)) {
      warnings.push('产品网格文件格式不符，三维预览可能缺失产品实体')
      return null
    }
    if (mesh.vertices.length < 9 || mesh.indices.length < 3) {
      warnings.push('产品网格为空，三维预览可能缺少产品实体')
      return null
    }
  } catch (error) {
    warnings.push('产品网格文件无法读取：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
  return meshPath
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return payload.error.trim()
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return run.error.trim()
  return '产品分析失败：计算组件没有返回结果，请稍后重试或检查输入文件。'
}

/**
 * 分析产品输入并写出 mold/<name>/input 下的分析结果
 */
export async function analyzeInput(args, env) {
  const options = env && typeof env === 'object' ? env : {}
  const input = args && typeof args === 'object' ? args : {}
  const warnings = []
  const workspace = typeof options.workspacePath === 'string' && options.workspacePath.trim() !== ''
    ? path.resolve(options.workspacePath)
    : ''
  const rawPath = String(input.path || '').trim()
  if (rawPath === '') {
    return { ok: false, error: '缺少产品文件路径：请提供产品图纸或三维模型文件', warnings }
  }
  if (workspace === '') {
    return { ok: false, error: '缺少会话工作区，无法读取产品文件；请在会话里上传产品图纸后重试', warnings }
  }
  const sourcePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(workspace, rawPath)
  let stat = null
  try {
    stat = fs.statSync(sourcePath)
  } catch {
    return { ok: false, error: '产品文件不存在：' + workspaceRelative(workspace, sourcePath), warnings }
  }
  if (!stat.isFile()) {
    return { ok: false, error: '产品路径不是文件：' + workspaceRelative(workspace, sourcePath), warnings }
  }
  const ext = path.extname(sourcePath).toLowerCase().replace('.', '')
  if (!SUPPORTED_FORMATS.includes(ext)) {
    return {
      ok: false,
      error: '不支持的产品格式 .' + (ext || '未知') + '；支持 ' + SUPPORTED_FORMATS.map((item) => item.toUpperCase()).join('、'),
      warnings,
    }
  }
  const name = sanitizeName(input.name || path.basename(sourcePath, path.extname(sourcePath)))
  const workDir = typeof options.workDir === 'string' && options.workDir.trim() !== ''
    ? (path.isAbsolute(options.workDir) ? path.resolve(options.workDir) : path.resolve(workspace, options.workDir))
    : path.join(workspace, 'mold', name)
  const inputDir = path.join(workDir, 'input')
  try {
    fs.mkdirSync(inputDir, { recursive: true })
  } catch (error) {
    return {
      ok: false,
      error: '无法创建分析输出目录：' + (error instanceof Error ? error.message : String(error)),
      warnings,
    }
  }
  const pythonInfo = resolvePython({ pythonPath: options.pythonPath }, options.logger)
  if (!pythonInfo || !pythonInfo.command) {
    return {
      ok: false,
      error: '缺少三维几何计算环境，请在插件设置中检查计算环境配置，或安装所需几何组件后重试。',
      warnings,
    }
  }
  const helperPath = path.join(pluginRootOf(options), 'host', 'python', 'mold_analyze.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '找不到产品分析计算组件，请检查插件安装是否完整。', warnings }
  }
  const timeoutMs = clampNumber(options.timeoutMs, 15000, 600000, 180000)
  const materialRaw = typeof input.material === 'string' ? normalizeMaterialId(input.material) : ''
  const thicknessRaw = finiteNumber(input.thicknessMm, 0)
  const request = {
    path: sourcePath,
    ext,
    workDir: inputDir,
    options: {
      material: materialRaw || null,
      profiledParting: true,
      orientation: input.orientation === 'keep' ? 'keep' : 'auto',
      thicknessMm: thicknessRaw > 0 ? roundNumber(thicknessRaw, 3) : 0,
    },
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始产品分析', { format: ext, python: pythonInfo.command })
  }
  const run = await runPythonHelper({
    helperPath,
    request,
    pythonPath: pythonInfo.command,
    timeoutMs,
    logger: options.logger,
  })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true || !payload.analysis) {
    return {
      ok: false,
      error: errorText(run, payload),
      warnings: payload && Array.isArray(payload.warnings) ? payload.warnings : [],
    }
  }
  const analysis = normalizeAnalysis(payload.analysis, { workspace, sourcePath, ext, name })
  const pythonWarnings = Array.isArray(payload.warnings) ? payload.warnings : []
  const sourceWarnings = Array.isArray(payload.analysis.source && payload.analysis.source.warnings)
    ? payload.analysis.source.warnings
    : []
  for (const warning of [...pythonWarnings, ...sourceWarnings]) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
  const plastic = await loadPlasticInfo(materialRaw || analysis.product.materialHint || '')
  if (plastic && finiteNumber(plastic.densityGCm3, 0) > 0) {
    analysis.product.weightG = roundNumber(analysis.product.volumeMm3 / 1000 * finiteNumber(plastic.densityGCm3, 1), 1)
    if (!analysis.product.materialHint) analysis.product.materialHint = normalizeMaterialId(plastic.id || plastic.name)
  }
  if (!analysis.product.thicknessHintMm && analysis.drawing && analysis.drawing.thicknessMm) {
    analysis.product.thicknessHintMm = roundNumber(analysis.drawing.thicknessMm, 3)
  }
  const meshPath = resolvePathField(payload.analysis.productMeshPath, inputDir)
  analysis.productMeshPath = validateMeshFile(meshPath, warnings)
  const stepPath = resolvePathField(payload.analysis.productStepPath, inputDir)
  if (stepPath && fs.existsSync(stepPath) && fs.statSync(stepPath).size > 200) {
    analysis.productStepPath = stepPath
  } else {
    if (stepPath) warnings.push('产品实体模型未生成，三维装配将对镶件做盒形凹腔降级')
    analysis.productStepPath = null
  }
  analysis.risks = buildRisks(analysis, plastic)
  if (!analysis.notes.length) {
    analysis.notes.push(analysis.source.base === '3d' ? '三维输入按实体几何分析' : '二维输入按图纸轮廓拉伸近似')
  }
  const analysisPath = path.join(inputDir, 'analysis.json')
  const reportPath = path.join(inputDir, '产品分析说明.md')
  const writtenLabels = []
  try {
    fs.writeFileSync(analysisPath, JSON.stringify(analysis, null, 2) + '\n', 'utf8')
    writtenLabels.push({ path: analysisPath, label: '产品分析记录' })
  } catch (error) {
    warnings.push('产品分析记录写入失败，请检查方案目录的写入权限。')
  }
  try {
    const report = buildInputReportMarkdown({
      name,
      analysis,
      risks: analysis.risks,
      files: [
        { path: analysisPath, label: '产品分析记录' },
        ...(analysis.productMeshPath ? [{ path: analysis.productMeshPath, label: '产品预览网格' }] : []),
        ...(analysis.productStepPath ? [{ path: analysis.productStepPath, label: '产品模型' }] : []),
      ],
      warnings,
    })
    fs.writeFileSync(reportPath, report + '\n', 'utf8')
    writtenLabels.push({ path: reportPath, label: '产品分析说明' })
  } catch (error) {
    warnings.push('产品分析说明写入失败，请检查方案目录的写入权限。')
  }
  const files = [...writtenLabels]
  if (analysis.productMeshPath) files.push({ path: analysis.productMeshPath, label: '产品预览网格' })
  if (analysis.productStepPath) files.push({ path: analysis.productStepPath, label: '产品模型' })
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('产品分析完成', {
      format: ext,
      volumeMm3: analysis.product.volumeMm3,
      holes: analysis.product.holes.length,
      risks: analysis.risks.length,
    })
  }
  return { ok: true, analysis, files, warnings }
}
