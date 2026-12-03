/**
 * 三轴钻铣仿真：把 plan 的铣削折线与钻孔落到 Z 向高度场。
 *
 * 只模拟材料去除的几何结果：平底/面铣按刀底高度、球头按球面高度、钻头按圆柱+顶角锥。
 * 不做机床运动学、夹具与刀柄碰撞、切削力、让刀、热变形与表面粗糙度。
 */
import { createGrid, gridCellSize, gridArea, gridStats } from './grid.js'
import { planStats } from './plan.js'

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function moveLength(from, to) {
  return Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)
}

function cellSizeFor(stock) {
  const span = Math.max(stock.x, stock.y)
  // 小件（精细轮廓、小支架）需要更细的高度场才能分辨细小特征。
  return clamp(span / 760, 0.01, 1.0)
}

function gridShape(stock, cellSize) {
  const cols = Math.max(40, Math.min(2000, Math.round(stock.x / cellSize) + 1))
  const rows = Math.max(40, Math.min(2000, Math.round(stock.y / cellSize) + 1))
  return { cols, rows }
}

/** 结果高度场：顶面 0，底面 -stock.z。 */
export function createStockGrid(stock, options = {}) {
  const cellSize = finite(options.cellSize, cellSizeFor(stock))
  const { cols, rows } = gridShape(stock, cellSize)
  return createGrid(-stock.x / 2, stock.x / 2, -stock.y / 2, stock.y / 2, cols, rows, 0)
}

function sweepFlat(grid, tool, from, to, cutTime = 0, timeGrid = null) {
  const radius = Math.max(0.02, tool.diameter / 2)
  const { x: cellX, y: cellY } = gridCellSize(grid)
  const minX = Math.min(from.x, to.x) - radius
  const maxX = Math.max(from.x, to.x) + radius
  const minY = Math.min(from.y, to.y) - radius
  const maxY = Math.max(from.y, to.y) + radius
  const ix0 = clamp(Math.floor((minX - grid.x0) / cellX), 0, grid.cols - 1)
  const ix1 = clamp(Math.ceil((maxX - grid.x0) / cellX), 0, grid.cols - 1)
  const iy0 = clamp(Math.floor((minY - grid.y0) / cellY), 0, grid.rows - 1)
  const iy1 = clamp(Math.ceil((maxY - grid.y0) / cellY), 0, grid.rows - 1)
  const dx = to.x - from.x
  const dy = to.y - from.y
  const lengthSq = dx * dx + dy * dy
  const isBall = tool.type === 'ball'
  for (let iy = iy0; iy <= iy1; iy += 1) {
    const py = grid.y0 + iy * cellY
    for (let ix = ix0; ix <= ix1; ix += 1) {
      const px = grid.x0 + ix * cellX
      let t = 0
      if (lengthSq > 1e-9) t = clamp(((px - from.x) * dx + (py - from.y) * dy) / lengthSq, 0, 1)
      const cx = from.x + dx * t
      const cy = from.y + dy * t
      const distance = Math.hypot(px - cx, py - cy)
      if (distance > radius + Math.min(cellX, cellY) * 0.15) continue
      // 垂直下刀（XY 不变）时 t 恒为 0，必须取两端较低点，否则钻削式插补不下料。
      const z = lengthSq > 1e-9 ? from.z + (to.z - from.z) * t : Math.min(from.z, to.z)
      const removeZ = isBall
        ? z + radius - Math.sqrt(Math.max(0, radius * radius - Math.min(distance, radius) ** 2))
        : z
      const index = ix + iy * grid.cols
      if (removeZ < grid.values[index]) {
        grid.values[index] = removeZ
        // 记录最后一次改变该格高度的时间：播放时格点在这一刻落到最终高度。
        if (timeGrid && cutTime > timeGrid[index]) timeGrid[index] = cutTime
      }
    }
  }
}

function sweepTool(grid, tool, from, to, cutTime = 0, timeGrid = null) {
  sweepFlat(grid, tool, from, to, cutTime, timeGrid)
}

function stampHole(grid, hole, stock, cutTime = 0, timeGrid = null) {
  const { x: cellX, y: cellY } = gridCellSize(grid)
  const radius = Math.max(0.02, hole.r)
  const ix0 = clamp(Math.floor((hole.x - radius - grid.x0) / cellX), 0, grid.cols - 1)
  const ix1 = clamp(Math.ceil((hole.x + radius - grid.x0) / cellX), 0, grid.cols - 1)
  const iy0 = clamp(Math.floor((hole.y - radius - grid.y0) / cellY), 0, grid.rows - 1)
  const iy1 = clamp(Math.ceil((hole.y + radius - grid.y0) / cellY), 0, grid.rows - 1)
  const bottom = -stock.z
  const through = hole.through || hole.depth <= bottom + 0.2
  for (let iy = iy0; iy <= iy1; iy += 1) {
    const py = grid.y0 + iy * cellY
    for (let ix = ix0; ix <= ix1; ix += 1) {
      const px = grid.x0 + ix * cellX
      const distance = Math.hypot(px - hole.x, py - hole.y)
      if (distance > radius + Math.min(cellX, cellY) * 0.15) continue
      const removeZ = through
        ? Math.min(hole.depth, bottom - 0.5)
        : hole.depth + 0.6 * Math.min(distance, radius)
      const index = ix + iy * grid.cols
      if (removeZ < grid.values[index]) {
        grid.values[index] = removeZ
        if (timeGrid && cutTime > timeGrid[index]) timeGrid[index] = cutTime
      }
    }
  }
}

/** 采样点是否已有切削面（用于空切估算）。 */
function materialHeightAt(grid, x, y) {
  if (x < grid.x0 || x > grid.x1 || y < grid.y0 || y > grid.y1) return NaN
  const { x: cellX, y: cellY } = gridCellSize(grid)
  const ix = clamp(Math.round((x - grid.x0) / cellX), 0, grid.cols - 1)
  const iy = clamp(Math.round((y - grid.y0) / cellY), 0, grid.rows - 1)
  return grid.values[ix + iy * grid.cols]
}

/**
 * 执行仿真。
 * @param {object} plan 中性刀路计划
 * @param {{ cellSize?: number }} options
 */
export function simulatePlan(plan, options = {}) {
  const stock = plan.stock
  const grid = createStockGrid(stock, options)
  const diagnostics = []
  const diagnosticKeys = new Set()
  const addDiagnostic = (severity, code, message) => {
    const key = severity + '|' + code
    if (diagnosticKeys.has(key)) return
    diagnosticKeys.add(key)
    diagnostics.push({ severity, code, message })
  }
  const toolMap = new Map((plan.tools || []).map((tool) => [tool.id, tool]))
  const bottom = -stock.z
  const margin = Math.max(stock.x, stock.y) * 0.05 + 5
  let cuttingMm = 0
  let rapidMm = 0
  let airCutMm = 0
  let cuttingSegments = 0
  let rapidSegments = 0
  let lowestZ = 0
  let highestZ = 0
  let clock = 0
  let lastTool = null
  const timeGrid = new Float32Array(grid.cols * grid.rows).fill(-1)

  const outsideEnvelope = (x, y) => Math.abs(x) > stock.x / 2 + margin || Math.abs(y) > stock.y / 2 + margin
  for (const operation of plan.operations || []) {
    const tool = toolMap.get(operation.tool)
    if (!tool) {
      addDiagnostic('error', 'unknown-tool', '工序 ' + operation.label + ' 引用了未注册刀具 ' + operation.tool + '。')
      continue
    }
    if (operation.tool !== lastTool) {
      if (lastTool) clock += 6
      lastTool = operation.tool
    }
    if (operation.kind === 'drill') {
      for (const hole of operation.holes || []) {
        const drillFrom = finite(hole.rPlane, 2)
        clock += (Math.abs(drillFrom - hole.depth) / Math.max(1, tool.plungeFeed)) * 60 + 1.2
        cuttingMm += Math.abs(hole.rPlane - hole.depth)
        lowestZ = Math.min(lowestZ, hole.depth)
        if (hole.r > tool.diameter / 2 + 0.1) {
          addDiagnostic('warning', 'drill-too-small', '孔 Φ' + (hole.r * 2).toFixed(1) + ' mm 使用 Ø' + tool.diameter + ' 钻头，直径不匹配。')
        }
        if (hole.depth < bottom) addDiagnostic('info', 'through-hole', '孔加工深度超过毛坯底面，按通孔处理。')
        if (outsideEnvelope(hole.x, hole.y)) addDiagnostic('warning', 'hole-outside-stock', '钻孔位置超出毛坯包络：X' + hole.x + ' / Y' + hole.y + '。')
        stampHole(grid, hole, stock, cuttingMm + rapidMm, timeGrid)
      }
      cuttingSegments += (operation.holes || []).length
      continue
    }
    let previous = null
    for (const move of operation.moves || []) {
      const point = { x: move.x, y: move.y, z: move.z }
      lowestZ = Math.min(lowestZ, point.z)
      highestZ = Math.max(highestZ, point.z)
      if (previous) {
        const length = moveLength(previous, point)
        const feed = finite(move.feed, tool.feed)
        if (move.type === 'rapid') {
          clock += (length / 15000) * 60
          rapidMm += length
          rapidSegments += 1
          if (point.z < 1 && point.z > bottom - 1 && Math.abs(point.x) <= stock.x / 2 && Math.abs(point.y) <= stock.y / 2) {
            addDiagnostic('warning', 'rapid-into-stock', '快速移动在毛坯高度范围内结束（' + operation.label + '，Z' + point.z + ' mm），存在撞料风险。')
          }
        } else {
          clock += (length / Math.max(1, feed)) * 60
          cuttingMm += length
          cuttingSegments += 1
          const samples = Math.max(2, Math.min(12, Math.ceil(length / 4)))
          let air = 0
          for (let index = 0; index <= samples; index += 1) {
            const ratio = index / samples
            const x = previous.x + (point.x - previous.x) * ratio
            const y = previous.y + (point.y - previous.y) * ratio
            const z = previous.z + (point.z - previous.z) * ratio
            const material = materialHeightAt(grid, x, y)
            if (Number.isFinite(material) && material <= z - 0.2) air += 1
          }
          airCutMm += (air / (samples + 1)) * length
          if (point.z < bottom - 1.5) {
            addDiagnostic('error', 'cut-below-stock', '切削深度超过毛坯底面：' + operation.label + '，Z' + point.z.toFixed(2) + ' mm。')
          }
          if (outsideEnvelope(point.x, point.y)) addDiagnostic('warning', 'outside-stock-envelope', '刀路超出毛坯包络：' + operation.label + '。')
          if (feed <= 0) addDiagnostic('warning', 'invalid-feed', operation.label + ' 存在非正进给。')
          sweepTool(grid, tool, previous, point, cuttingMm + rapidMm, timeGrid)
        }
      }
      previous = point
    }
  }
  if (!plan.operations || !plan.operations.length) {
    addDiagnostic('error', 'empty-plan', '刀路计划为空，无法仿真。')
  }
  const area = gridArea(grid)
  const bottomClamp = bottom - 2
  let remainingVolume = 0
  let lowCells = 0
  let highCells = 0
  for (const value of grid.values) {
    const height = clamp(value, bottomClamp, 0)
    remainingVolume += (height - bottom) * area
    if (height < -0.5) lowCells += 1
    else highCells += 1
  }
  const stockVolume = stock.x * stock.y * stock.z
  remainingVolume = Math.max(0, Math.min(stockVolume, remainingVolume))
  const removedVolume = Math.max(0, stockVolume - remainingVolume)
  if (cuttingMm > 150 && airCutMm / cuttingMm > 0.62) {
    addDiagnostic('warning', 'high-air-cut', '空切比例约 ' + Math.round((airCutMm / cuttingMm) * 100) + '%，刀路可能大量走空或多次重复清腔。')
  }
  if (diagnostics.length === 0) addDiagnostic('info', 'simulation-clean', '仿真已生成结果，未发现结构性风险；几何结果仍需按实机校核。')
  const estimated = planStats(plan)
  return {
    grid,
    timeGrid,
    pathLength: Math.max(1, cuttingMm + rapidMm),
    durationSec: Math.max(1, Math.round(clock)),
    cellSize: gridCellSize(grid),
    stats: {
      cuttingMm: Math.round(cuttingMm * 10) / 10,
      rapidMm: Math.round(rapidMm * 10) / 10,
      airCutMm: Math.round(airCutMm * 10) / 10,
      estimatedSeconds: estimated.estimatedSeconds,
      toolChanges: estimated.toolChanges,
      moves: estimated.moves,
      operationCount: (plan.operations || []).length,
      cuttingSegments,
      rapidSegments,
      removedVolume: Math.round(removedVolume * 10) / 10,
      remainingVolume: Math.round(remainingVolume * 10) / 10,
      removalPercent: stockVolume > 0 ? Math.round((removedVolume / stockVolume) * 1000) / 10 : 0,
      lowestZ: Math.round(lowestZ * 100) / 100,
      highestZ: Math.round(highestZ * 100) / 100,
      gridCols: grid.cols,
      gridRows: grid.rows,
    },
    diagnostics,
    gridStats: gridStats(grid),
  }
}
