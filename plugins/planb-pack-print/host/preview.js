/**
 * .pack 场景组装：把几何、拼版、印刷、BOM、报价与风险收敛为一个只读 JSON。
 *
 * 预览客户端只读 document.content，不访问宿主 HTTP；这里不写绝对路径，不内联
 * OBJ/STL 文本。折叠树和刀模路径数据量很小，足以控制在宿主 2 MB 预览上限内。
 */
import { SCENE_SCHEMA, PLUGIN_VERSION, MAX_PREVIEW_BYTES } from './contracts.js'

function clonePoints(points) {
  return (Array.isArray(points) ? points : []).map((point) => [Number(point[0]) || 0, Number(point[1]) || 0])
}

function copyFlat(flat) {
  return {
    widthMm: Number(flat.widthMm) || 0,
    heightMm: Number(flat.heightMm) || 0,
    minX: Number(flat.minX) || 0,
    minY: Number(flat.minY) || 0,
    paths: (flat.paths || []).map((path) => ({ points: clonePoints(path.points), kind: String(path.kind || 'cut'), label: String(path.label || ''), closed: Boolean(path.closed) })),
    processLayers: (flat.processLayers || []).map((layer) => ({
      id: String(layer.id || ''), kind: String(layer.kind || 'other'), name: String(layer.name || layer.kind || '工艺'), color: String(layer.color || '#5f6f82'),
      paths: (layer.paths || []).map((path) => ({ points: clonePoints(path.points), closed: Boolean(path.closed), filled: Boolean(path.filled) })),
    })),
    outerContour: clonePoints(flat.outerContour),
    holes: (flat.holes || []).map((hole) => clonePoints(hole)),
    labels: (flat.labels || []).map((label) => ({ x: Number(label.x) || 0, y: Number(label.y) || 0, text: String(label.text || ''), size: Number(label.size) || 3, weight: Number(label.weight) || 500, anchor: String(label.anchor || 'middle') })),
    dims: (flat.dims || []).map((dim) => ({ x1: Number(dim.x1) || 0, y1: Number(dim.y1) || 0, x2: Number(dim.x2) || 0, y2: Number(dim.y2) || 0, offset: Number(dim.offset) || 0, text: String(dim.text || ''), orientation: dim.orientation === 'v' ? 'v' : 'h' })),
    bleedOutline: clonePoints(flat.bleedOutline),
    metrics: {
      dielineAreaMm2: Number(flat.metrics && flat.metrics.dielineAreaMm2) || 0,
      boardAreaMm2: Number(flat.metrics && flat.metrics.boardAreaMm2) || 0,
      printableAreaMm2: Number(flat.metrics && flat.metrics.printableAreaMm2) || 0,
      glueAreaMm2: Number(flat.metrics && flat.metrics.glueAreaMm2) || 0,
      panelCount: Number(flat.metrics && flat.metrics.panelCount) || 0,
    },
  }
}

function copyFold(fold) {
  return {
    nodes: (fold.nodes || []).map((node) => ({
      id: String(node.id || ''),
      name: String(node.name || ''),
      parentId: node.parentId == null ? null : String(node.parentId),
      kind: String(node.kind || 'panel'),
      role: String(node.role || ''),
      polygon: clonePoints(node.polygon),
      hinge: node.hinge ? { origin: [Number(node.hinge.origin[0]) || 0, Number(node.hinge.origin[1]) || 0, Number(node.hinge.origin[2]) || 0], axis: [Number(node.hinge.axis[0]) || 0, Number(node.hinge.axis[1]) || 0, Number(node.hinge.axis[2]) || 0] } : null,
      targetDeg: Number(node.targetDeg) || 0,
      stage: String(node.stage || 'body'),
      color: String(node.color || '#c9d7e8'),
      opacity: Number(node.opacity) || 1,
    })),
    stages: (fold.stages || []).map((stage) => ({
      id: String(stage.id || ''),
      label: String(stage.label || ''),
      start: Number(stage.start) || 0,
      end: Number(stage.end) || 0,
      description: String(stage.description || ''),
      nodeIds: (stage.nodeIds || []).map((id) => String(id)),
    })),
    foldedBBox: {
      min: (fold.foldedBBox && fold.foldedBBox.min) || [0, 0, 0],
      max: (fold.foldedBBox && fold.foldedBBox.max) || [0, 0, 0],
      size: (fold.foldedBBox && fold.foldedBBox.size) || [0, 0, 0],
    },
    notes: (fold.notes || []).map((note) => String(note)),
  }
}

function copyMesh(mesh) {
  return {
    vertices: (mesh && mesh.vertices || []).map((point) => [Number(point[0]) || 0, Number(point[1]) || 0, Number(point[2]) || 0]),
    faces: (mesh && mesh.faces || []).map((face) => [Number(face[0]) || 0, Number(face[1]) || 0, Number(face[2]) || 0]),
    bbox: mesh && mesh.bbox ? { min: (mesh.bbox.min || [0, 0, 0]).slice(0, 3), max: (mesh.bbox.max || [0, 0, 0]).slice(0, 3) } : { min: [0, 0, 0], max: [0, 0, 0] },
    triangleCount: Number(mesh && mesh.triangleCount) || 0,
    vertexCount: Number(mesh && mesh.vertexCount) || 0,
  }
}

export function previewBox(box, spec) {
  return {
    style: box.style,
    styleName: box.styleName,
    styleCode: box.styleCode,
    family: box.family,
    closure: box.closure,
    tuck: box.tuck,
    dimensions: box.dimensions,
    board: box.board,
    structure: box.structure || null,
    flat: copyFlat(box.flat),
    fold: copyFold(box.fold),
    mesh: spec.family === 'flexible' ? undefined : copyMesh(box.mesh),
    meshStats: { vertices: box.mesh.vertexCount, triangles: box.mesh.triangleCount, bboxMm: box.mesh.bbox },
    metrics: box.metrics,
  }
}

/** 组装 PackScene。 */
export function buildScene({ id, name, spec, box, imposition, plan, artifacts, warnings, boundaries }) {
  const scene = {
    schema: SCENE_SCHEMA,
    version: PLUGIN_VERSION,
    id: String(id || spec.style || '包装方案'),
    name: String(name || spec.styleName || '包装印刷方案'),
    generatedAt: new Date().toISOString(),
    summary: plan.summary,
    preflight: plan.preflight,
    spec,
    box: previewBox(box, spec),
    imposition,
    printing: plan.printing,
    bom: plan.bom,
    cost: plan.cost,
    process: plan.process,
    risks: plan.risks,
    assumptions: plan.assumptions,
    warnings: Array.from(new Set([...(warnings || []), ...(plan.warnings || [])].map((item) => String(item)).filter(Boolean))),
    boundaries: (boundaries || []).map((item) => String(item)),
    artifacts: (artifacts || []).map((item) => ({
      id: String(item.id || ''),
      label: String(item.label || ''),
      path: String(item.path || ''),
      format: String(item.format || ''),
    })),
    exportGuide: plan.exportGuide || {},
  }
  const text = JSON.stringify(scene)
  if (Buffer.byteLength(text, 'utf8') > MAX_PREVIEW_BYTES) {
    throw new Error('方案内容超过预览容量上限，请减少拼版候选或图纸数据后重试。')
  }
  return scene
}

export default { buildScene }
