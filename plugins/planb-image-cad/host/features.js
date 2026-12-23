const FEATURE_OPS = new Set(['box', 'cylinder', 'extrude', 'hole', 'slot', 'window', 'fillet'])

function numberValue(value, fallback = 0) {
  if (value === undefined) return fallback
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) throw new Error('特征尺寸与坐标必须是数值')
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new Error('特征尺寸与坐标必须是有限数')
  return parsed
}

function vectorValue(value, fallback = [0, 0, 0]) {
  if (value === undefined) return fallback.map((v) => numberValue(v))
  if (!Array.isArray(value) || value.length < 2 || value.length > 3) throw new Error('请提供二维或三维坐标')
  return [numberValue(value[0]), numberValue(value[1]), numberValue(value[2], 0)]
}

function positive(value) {
  const n = numberValue(value)
  if (n <= 0) throw new Error('尺寸缺失或不大于零，请补充真实尺寸')
  return n
}

function wireScript(feature, shape) {
  const center = vectorValue(feature.center)
  const plane = 'cq.Workplane("XY").center(' + center[0] + ', ' + center[1] + ')'
  const angle = numberValue(feature.angle)
  if (shape === 'hole') return plane + '.circle(' + positive(feature.diameter ?? feature.d) / 2 + ').val()'
  if (shape === 'slot') {
    const diameter = positive(feature.diameter)
    const length = positive(feature.length)
    if (length <= diameter) throw new Error('长圆槽总长必须大于槽宽')
    return plane + '.slot2D(' + length + ', ' + diameter + ', ' + angle + ').val()'
  }
  if (!['window', 'rectangle', 'rounded-rectangle'].includes(shape)) throw new Error('不支持的外轮廓类型')
  const w = positive(feature.width)
  const h = positive(feature.height)
  const radius = numberValue(feature.radius)
  if (radius < 0 || radius >= Math.min(w, h) / 2) throw new Error('圆角半径超出矩形轮廓')
  const rect = plane + '.rect(' + w + ', ' + h + ').val()'
  const rounded = radius ? '(lambda wire: wire.fillet2D(' + radius + ', wire.Vertices()))(' + rect + ')' : rect
  return rounded + '.rotate((' + center[0] + ',' + center[1] + ',0),(' + center[0] + ',' + center[1] + ',1),' + angle + ')'
}

function featureScript(part) {
  const name = String((part && (part.id || part.name)) || '零件')
  const features = part && Array.isArray(part.features) ? part.features : []
  const dims = part && part.dimensions && typeof part.dimensions === 'object' ? part.dimensions : {}
  const lines = []
  let hasBase = false
  for (const feature of features) {
    if (!feature || !FEATURE_OPS.has(String(feature.op || ''))) throw new Error(name + '：含有不支持的特征类型')
    const op = String(feature.op || '')
    if (hasBase && ['box', 'cylinder', 'extrude'].includes(op)) throw new Error(name + ' 含多个独立基体，请分别声明零件或显式提供组合脚本')
    if (op === 'box') {
      const size = vectorValue(feature.size, [dims.x ?? dims.length, dims.y ?? dims.width, dims.z ?? dims.thickness ?? dims.height]).map(positive)
      const origin = vectorValue(feature.origin || feature.center, [0, 0, 0])
      lines.push('solid = cq.Workplane("XY").box(' + size[0] + ', ' + size[1] + ', ' + size[2] + ').translate((' + origin[0] + ', ' + origin[1] + ', ' + origin[2] + '))')
      hasBase = true
    } else if (op === 'cylinder') {
      const diameter = positive(feature.diameter ?? feature.d ?? dims.diameter)
      const height = positive(feature.height ?? feature.h ?? dims.height)
      const origin = vectorValue(feature.origin || feature.center, [0, 0, 0])
      lines.push('solid = cq.Workplane("XY").workplane(offset=' + origin[2] + ').center(' + origin[0] + ', ' + origin[1] + ').circle(' + (diameter / 2.0) + ').extrude(' + height + ')')
      hasBase = true
    } else if (op === 'extrude') {
      const profile = Array.isArray(feature.profile) ? feature.profile : []
      if (!feature.outline && profile.length < 3) throw new Error(name + ' 的拉伸轮廓至少需要三个点')
      const points = profile.map((point) => '(' + numberValue(point[0]) + ', ' + numberValue(point[1]) + ')').join(', ')
      const height = positive(feature.height ?? dims.thickness ?? dims.z ?? dims.height)
      const origin = vectorValue(feature.origin, [0, 0, 0])
      const outline = feature.outline
      const wire = outline ? wireScript(outline, outline.kind) : 'cq.Workplane("XY").polyline([' + points + ']).close().val()'
      lines.push('outer = ' + wire)
      lines.push('solid = cq.Workplane("XY").newObject([cq.Solid.extrudeLinear(outer, [], cq.Vector(0,0,' + height + '))]).translate((' + origin.join(',') + '))')
      hasBase = true
    } else if (['hole', 'slot', 'window'].includes(op)) {
      if (!hasBase) throw new Error(name + ' 缺少孔槽所属基体')
      const depth = numberValue(feature.depth, 0)
      if (depth < 0) throw new Error('孔槽深度不能为负数')
      lines.push('bounds = solid.val().BoundingBox()')
      if (depth > 0) lines.push('if ' + depth + ' >= bounds.zlen: raise ValueError("盲孔或盲槽深度达到板厚，贯通请设 depth=0")')
      lines.push('wire = ' + wireScript({ ...feature, center: feature.center ?? feature.origin }, op))
      lines.push('start = ' + (depth ? 'bounds.zmax - ' + depth : 'bounds.zmin - 1'))
      lines.push('tool = cq.Solid.extrudeLinear(wire, [], cq.Vector(0,0,bounds.zmax + 1 - start)).translate((0,0,start))')
      lines.push('before = solid.val().Volume()', 'solid = solid.cut(tool)')
      lines.push('if before - solid.val().Volume() <= 1e-8: raise ValueError("孔槽未切入实体，请复核中心和深度")')
    } else if (op === 'fillet') {
      if (!hasBase) throw new Error(name + '：圆角需要放在基体特征之后')
      const radius = positive(feature.radius)
      lines.push('solid = solid.edges().fillet(' + radius + ')')
    }
  }
  if (!hasBase) throw new Error(name + ' 缺少基体特征，请提供 box、cylinder、extrude 或零件脚本')
  lines.push('if len(solid.solids().vals()) != 1: raise ValueError("参数化零件必须为单个连通实体，请复核开口")')
  lines.push('result = solid')
  return lines.join('\n')
}

export { FEATURE_OPS, featureScript }
