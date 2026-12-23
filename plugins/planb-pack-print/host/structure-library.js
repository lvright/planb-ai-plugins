/**
 * 结构数据模型库解析：把 data/structures.json 中的结构规则换算成当前盒型/纸厚的
 * 毫米参数。几何层只消费解析后的参数，不把公式散落在多边形代码里。
 *
 * 数据是工程参考与常见刀模做法，不是 FEFCO/ECMA 标准原文；尺寸基准与纸厚补偿
 * 必须在输出中保留，方便与实际产品/刀模厂复核。
 */
import * as catalogDefault from './catalog.js'

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function loadStructure(styleId, catalog) {
  const cat = catalog && typeof catalog.getStructure === 'function' ? catalog : catalogDefault
  return cat.getStructure(styleId) || null
}

/**
 * 解析结构参数。所有输出单位为 mm；使用盒型外尺寸与纸板标称厚度。
 * 返回的 params 是 3D/2D 几何的单一来源，便于回归测试。
 */
export function resolveStructure(spec, catalog) {
  const styleId = String(spec && spec.style || '')
  const structure = loadStructure(styleId, catalog)
  if (!structure) {
    return {
      available: false,
      id: styleId,
      standard: '未登记',
      source: '内置通用结构',
      dimensionBasis: 'outside',
      params: {},
      warnings: ['结构库未登记盒型 ' + styleId + '，使用内置兜底参数；刀模厂复核前不要用于生产。'],
    }
  }
  const L = number(spec.lengthMm)
  const W = number(spec.widthMm)
  const D = number(spec.depthMm)
  const t = Math.max(0.2, number(spec.boardThicknessMm, 0.4))
  const f = structure.features || {}
  const warnings = []
  const params = { boardThicknessMm: round(t, 3) }

  if (f.glue) {
    const glue = f.glue
    const width = clamp(W * number(glue.widthRatio, 0.22), number(glue.minMm, 10), number(glue.maxMm, 16))
    params.glueWidthMm = round(width, 2)
    params.glueCornerCutMm = round(number(glue.cornerCutMm, 2.5), 2)
  }
  if (f.tuck) {
    const tuck = f.tuck
    const depth = clamp(W - 2 * t - number(tuck.clearanceMm, 1.5), number(tuck.minDepthMm, 10), W * 0.96)
    const lipDepth = clamp(W * number(tuck.lipDepthRatio, 0.18), number(tuck.lipMinMm, 8), number(tuck.lipMaxMm, 14))
    const lipWidth = clamp(L * number(tuck.lipWidthRatio, 0.72), 20, Math.max(20, L - 2 * t))
    params.tuckDepthMm = round(depth, 2)
    params.lipDepthMm = round(lipDepth, 2)
    params.lipWidthMm = round(lipWidth, 2)
    params.lipWidthRatio = round(lipWidth / Math.max(1, L), 3)
    params.lipCornerMm = round(number(tuck.lipCornerMm, 2), 2)
    params.lipFoldDeg = number(tuck.foldDeg, 90)
    params.tuckClearanceMm = round(number(tuck.clearanceMm, 1.5), 2)
  }
  if (f.dust) {
    const dust = f.dust
    const depth = clamp(W * number(dust.depthRatio, 0.9), number(dust.minMm, 12), Math.max(12, W - 2 * t - number(dust.clearanceMm, 1)))
    const inset = clamp(L * number(dust.insetRatio, 0.06), 3, L * 0.12)
    params.dustDepthMm = round(Math.min(depth, (L - 2 * t - 1) / 2), 2)
    params.dustInsetMm = round(inset, 2)
    params.dustChamferMm = round(number(dust.chamferMm, 3), 2)
    params.dustClearanceMm = round(number(dust.clearanceMm, 1), 2)
  }
  if (f.major) {
    params.majorChamferMm = round(number(f.major.chamferMm, 3), 2)
    params.majorShoulderInsetMm = round(number(f.major.shoulderInsetMm, 0), 2)
    if (structure.family === 'corrugated') {
      params.majorDepthMm = round(Math.max(20, W * f.major.depthRatio - number(f.major.gapMm, 2)), 2)
      params.minorDepthMm = round(Math.max(20, W / 2 - number(f.minor && f.minor.gapMm, 2)), 2)
      params.minorInsetMm = round(Math.max(0, L * number(f.minor && f.minor.insetRatio, 0.04)), 2)
      params.flapGapMm = round(number(f.major.gapMm, 2), 2)
    }
  }
  if (f.wall) {
    params.wallCornerReliefMm = round(number(f.wall.cornerReliefMm, 1.5), 2)
    params.wallInsetMm = round(number(f.wall.wallInsetMm, 0), 2)
  }
  if (f.panel) params.cornerReliefMm = round(number(f.panel.cornerReliefMm, 0), 2)

  if (t >= 0.6 && structure.closure === 'tuck') warnings.push('纸板厚度 ' + t + ' mm 较厚：插口深度与防尘翼已按纸厚扣减，实际压痕/回弹需打样。')
  if (structure.id === 'tray' && D > Math.min(L, W) * 1.2) warnings.push('浅盘墙高 ' + D + ' mm 相对底板偏大，深盘折起后墙板稳定性需复核。')

  return {
    available: true,
    id: structure.id,
    name: structure.name,
    code: structure.code,
    standard: structure.standard,
    family: structure.family,
    closure: structure.closure,
    dimensionBasis: structure.dimensionBasis || 'outside',
    source: '结构数据模型库',
    version: (catalog && catalog.STRUCTURES_DATA && catalog.STRUCTURES_DATA.updated) || '2026-12-10',
    panelSequence: Array.isArray(structure.panelSequence) ? structure.panelSequence.slice() : [],
    features: structure.features || {},
    reference: structure.reference || {},
    knownSample: structure.knownSample || null,
    notes: Array.isArray(structure.notes) ? structure.notes.slice() : [],
    params,
    warnings,
  }
}

export function listStructureReferences(catalog) {
  const cat = catalog && typeof catalog.listStructures === 'function' ? catalog : catalogDefault
  return cat.listStructures()
}

export default { resolveStructure, listStructureReferences }
