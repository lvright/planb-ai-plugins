/**
 * 预览实体化编排：实体网格 + 场数据 + 成型轮廓。
 *
 * 2D 图纸走水密实体（顶面按结果高度细分、孔与型腔真实开口），3D/STL 目标与
 * 无图纸报告走高度场闭合实体。三者共用同一套场数据与轮廓，客户端只做渲染。
 */
import { buildPartSolid } from './solid.js'
import { buildGridSolid } from './gridsolid.js'
import { buildField, buildContours } from './field.js'
import { encodeMesh, encodeField, encodeContours } from './encode.js'

export function buildPreviewResult(options) {
  const grid = options.grid
  const target = options.target || null
  let mesh = null
  if (target && target.kind === '2d') {
    mesh = buildPartSolid({
      target,
      stock: options.stock,
      grid,
      faceDepth: options.faceDepth,
      diff: options.diff || null,
      diffBoundary: options.diffBoundary || null,
      regionMask: options.mask || null,
    })
  } else {
    mesh = buildGridSolid({ grid, mask: options.mask || null, stock: options.stock })
  }
  const field = buildField({
    grid,
    timeGrid: options.timeGrid || null,
    durationSec: options.durationSec || 1,
    diff: options.diff || null,
    diffBoundary: options.diffBoundary || null,
    mask: options.mask || null,
    maxDimension: 256,
  })
  const contours = buildContours({ grid, stock: options.stock, mask: options.mask || null })
  return {
    mesh: encodeMesh(mesh),
    field: encodeField(field),
    contours: encodeContours(contours),
    stats: mesh.stats,
    bbox: mesh.bbox,
  }
}
