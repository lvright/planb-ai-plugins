/**
 * 工艺识别：从图纸几何与文本线索判别零件加工工艺路线。
 *
 * 输出 milling / turning / wire-edm 等建议通道与置信度，供 generate 选择
 * 仿真内核。判别依据：外轮廓长宽比（回转体细长）、圆孔与圆弧占比（棱柱件
 * 特征）、图纸文本关键词（轴/棒/车削 vs 板/腔/槽）。只给建议，不强制。
 */

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function outlineBounds(points) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points || []) {
    const x = finite(p.x, NaN)
    const y = finite(p.y, NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  if (!Number.isFinite(minX)) return null
  return { width: maxX - minX, height: maxY - minY }
}

const TURNING_HINTS = ['轴', '棒', '棍', '销', '车削', '外圆', '回转', 'shaft', 'rod', 'turning']
const MILLING_HINTS = ['板', '腔', '槽', '型腔', '铣', '钻', '法兰', '支座', 'mill', 'pocket']
const WIRE_HINTS = ['慢走丝', '线割', '线切割', 'wedm', 'wire']

/**
 * 判别工艺。drawing 为 inspectDrawing 的结果（含 outerLoops/bounds/counts）。
 * 返回 { process, confidence, reason, turningHint }。
 */
export function classifyProcess(drawing = {}, options = {}) {
  const text = [options.fileName, drawing.title, ...(drawing.warnings || [])].filter(Boolean).join(' ').toLowerCase()
  // 兼容多种 drawing 形状：优先用最大外轮廓的 bounds，其次 drawing.bounds
  const outerLoops = Array.isArray(drawing.outerLoops) ? drawing.outerLoops : []
  const primaryLoop = outerLoops.reduce((best, loop) => {
    if (!loop || !Array.isArray(loop.points) || loop.points.length < 2) return best
    if (!best) return loop
    return loop.points.length > best.points.length ? loop : best
  }, null)
  const outline = drawing.outline || primaryLoop
  const bounds = outline ? outlineBounds(outline.points) : (drawing.bounds ? { width: drawing.bounds.width, height: drawing.bounds.depth } : null)
  const holes = Array.isArray(drawing.holes) ? drawing.holes.length : 0
  const circles = Array.isArray(drawing.circles) ? drawing.circles.length : 0

  const hasWire = WIRE_HINTS.some((k) => text.includes(k))
  const hasTurningWord = TURNING_HINTS.some((k) => text.includes(k))
  const hasMillingWord = MILLING_HINTS.some((k) => text.includes(k))

  // 回转体几何特征：长宽比悬殊（>=3:1）且几乎没有内孔特征
  let slender = false
  let aspect = 1
  if (bounds && bounds.width > 0 && bounds.height > 0) {
    aspect = Math.max(bounds.width, bounds.height) / Math.max(1e-9, Math.min(bounds.width, bounds.height))
    slender = aspect >= 3
  }

  if (hasWire) {
    return { process: 'wire-edm', confidence: 0.8, reason: '图纸文本含慢走丝/线割关键词', turningHint: null }
  }
  if (slender && (holes + circles) <= 2) {
    return {
      process: 'turning',
      confidence: hasTurningWord ? 0.95 : 0.8,
      reason: '外轮廓长宽比 ' + aspect.toFixed(1) + ':1（细长回转体），内孔 ' + holes + ' 个',
      turningHint: bounds,
    }
  }
  if (hasTurningWord && slender) {
    return { process: 'turning', confidence: 0.9, reason: '文本含车削/轴类关键词且轮廓细长', turningHint: bounds }
  }
  if (hasMillingWord || holes >= 3) {
    return { process: 'milling', confidence: 0.85, reason: '文本含铣削关键词或孔/槽特征较多（' + holes + ' 孔）', turningHint: null }
  }
  // 默认棱柱件走铣削
  return { process: 'milling', confidence: 0.6, reason: '无明显回转体特征，按棱柱件铣削处理', turningHint: null }
}
