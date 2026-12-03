/**
 * 2D 俯视对比图（v3）：图纸轮廓、成型轮廓、偏差热图、刀路、孔位与测量。
 *
 * 画布按 devicePixelRatio 输出，热图来自 v3 场数据，轮廓来自宿主提取的成型边界；
 * 所有图层共用一套世界→屏幕变换，缩放/平移/悬停/测量都在世界坐标里计算。
 */
const TWO_PI = Math.PI * 2

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function sampleField(field, x, y, key) {
  if (!field || x < field.x0 || x > field.x1 || y < field.y0 || y > field.y1) return NaN
  const fx = ((x - field.x0) / Math.max(1e-9, field.x1 - field.x0)) * (field.cols - 1)
  const fy = ((y - field.y0) / Math.max(1e-9, field.y1 - field.y0)) * (field.rows - 1)
  const x0 = clamp(Math.floor(fx), 0, field.cols - 1)
  const y0 = clamp(Math.floor(fy), 0, field.rows - 1)
  const x1 = Math.min(field.cols - 1, x0 + 1)
  const y1 = Math.min(field.rows - 1, y0 + 1)
  const tx = fx - x0
  const ty = fy - y0
  const values = field[key]
  const v00 = values[x0 + y0 * field.cols]
  const v10 = values[x1 + y0 * field.cols]
  const v01 = values[x0 + y1 * field.cols]
  const v11 = values[x1 + y1 * field.cols]
  if (![v00, v10, v01, v11].every(Number.isFinite)) return NaN
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty
}

export class CncViewer2D {
  constructor(canvas, job, palette, options = {}) {
    if (!canvas) throw new Error('2D 画布不存在')
    this.canvas = canvas
    this.job = job
    this.palette = palette || {}
    this.options = {
      showToolpath: options.showToolpath !== false,
      showTarget: options.showTarget !== false,
      showCompare: options.showCompare !== false,
      onViewChange: options.onViewChange || null,
      onMeasure: options.onMeasure || null,
    }
    this.zoom = 1
    this.pan = { x: 0, y: 0 }
    this.center = { x: 0, y: 0 }
    this.scale = 1
    this.fitScale = 1
    this.hover = null
    this.measureMode = false
    this.measure = []
    this.progress = 1
    this.activeOp = null
    this.dpr = 1
    this.width = 1
    this.height = 1
    this.dirty = true
    this.disposed = false
    this.heatmap = this.buildHeatmap()
    this.bounds = this.computeBounds()
    this.bind()
    this.observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null
    if (this.observer) this.observer.observe(canvas)
    this.resize()
    this.render = this.render.bind(this)
    this.raf = requestAnimationFrame(this.render)
  }

  computeBounds() {
    const stock = this.job.stock || { x: 100, y: 100 }
    let minX = -stock.x / 2
    let maxX = stock.x / 2
    let minY = -stock.y / 2
    let maxY = stock.y / 2
    const loops = []
    if (this.job.target && Array.isArray(this.job.target.outerLoops)) {
      for (const loop of this.job.target.outerLoops) loops.push(loop)
    }
    for (const loop of loops) {
      for (let index = 0; index + 1 < loop.length; index += 2) {
        minX = Math.min(minX, loop[index])
        maxX = Math.max(maxX, loop[index])
        minY = Math.min(minY, loop[index + 1])
        maxY = Math.max(maxY, loop[index + 1])
      }
    }
    const padding = 0.04 * Math.max(1, maxX - minX, maxY - minY)
    return { minX: minX - padding, maxX: maxX + padding, minY: minY - padding, maxY: maxY + padding }
  }

  buildHeatmap() {
    const field = this.job.field
    if (!field) return null
    const canvas = document.createElement('canvas')
    canvas.width = field.cols
    canvas.height = field.rows
    const context = canvas.getContext('2d')
    if (!context) return null
    const image = context.createImageData(field.cols, field.rows)
    const tolerance = this.job.compare && Number.isFinite(this.job.compare.tolerance) ? this.job.compare.tolerance : 0.3
    const residual = this.hexToRgb(this.palette.residual || '#df9a3c')
    const overcut = this.hexToRgb(this.palette.overcut || '#cf574a')
    for (let index = 0; index < field.mask.length; index += 1) {
      if (!field.mask[index]) continue
      const value = field.diff[index]
      if (!Number.isFinite(value)) continue
      const magnitude = Math.abs(value)
      if (magnitude <= tolerance) continue
      const color = value > 0 ? residual : overcut
      const strength = clamp((magnitude - tolerance) / Math.max(tolerance, 0.01), 0, 1)
      const boundary = field.boundary && field.boundary[index]
      const alpha = Math.round((50 + strength * 150) * (boundary ? 0.32 : 1))
      const iy = Math.floor(index / field.cols)
      const offset = (index - iy * field.cols + (field.rows - 1 - iy) * field.cols) * 4
      image.data[offset] = color[0]
      image.data[offset + 1] = color[1]
      image.data[offset + 2] = color[2]
      image.data[offset + 3] = alpha
    }
    context.putImageData(image, 0, 0)
    return canvas
  }

  hexToRgb(value) {
    const text = String(value || '').replace('#', '')
    if (text.length !== 6) return [128, 128, 128]
    return [parseInt(text.slice(0, 2), 16), parseInt(text.slice(2, 4), 16), parseInt(text.slice(4, 6), 16)]
  }

  bind() {
    this.onWheel = (event) => {
      event.preventDefault()
      const rect = this.canvas.getBoundingClientRect()
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      this.zoomBy(event.deltaY < 0 ? 1.18 : 1 / 1.18, point)
    }
    this.onPointerDown = (event) => {
      if (event.button !== 0) return
      const rect = this.canvas.getBoundingClientRect()
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      if (this.measureMode) {
        const world = this.screenToWorld(point.x, point.y)
        this.measure.push(world)
        if (this.measure.length > 2) this.measure = [world]
        if (this.measure.length === 2 && typeof this.options.onMeasure === 'function') {
          const [a, b] = this.measure
          const distance = Math.hypot(b.x - a.x, b.y - a.y)
          this.options.onMeasure({ points: this.measure.slice(), distance, dx: Math.abs(b.x - a.x), dy: Math.abs(b.y - a.y), dz: 0 })
        }
        this.dirty = true
        return
      }
      this.dragging = { x: event.clientX, y: event.clientY, panX: this.pan.x, panY: this.pan.y }
      try { this.canvas.setPointerCapture(event.pointerId) } catch { /* 合成事件没有活动指针 */ }
    }
    this.onPointerMove = (event) => {
      const rect = this.canvas.getBoundingClientRect()
      const local = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      if (this.dragging) {
        this.pan.x = this.dragging.panX + (event.clientX - this.dragging.x)
        this.pan.y = this.dragging.panY + (event.clientY - this.dragging.y)
        this.dirty = true
        return
      }
      this.hover = this.screenToWorld(local.x, local.y)
      this.dirty = true
    }
    this.onPointerUp = (event) => {
      this.dragging = null
      try { if (this.canvas.hasPointerCapture && this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId) } catch { /* 指针已释放 */ }
    }
    this.onLeave = () => { this.hover = null; this.dirty = true }
    this.onDoubleClick = () => this.resetView()
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointerleave', this.onLeave)
    this.canvas.addEventListener('dblclick', this.onDoubleClick)
  }

  worldToScreen(x, y) {
    return {
      x: this.width / 2 + (x - this.center.x) * this.scale + this.pan.x,
      y: this.height / 2 - (y - this.center.y) * this.scale + this.pan.y,
    }
  }

  screenToWorld(x, y) {
    return {
      x: this.center.x + (x - this.width / 2 - this.pan.x) / this.scale,
      y: this.center.y - (y - this.height / 2 - this.pan.y) / this.scale,
    }
  }

  fit() {
    const width = this.bounds.maxX - this.bounds.minX
    const height = this.bounds.maxY - this.bounds.minY
    this.center = { x: (this.bounds.minX + this.bounds.maxX) / 2, y: (this.bounds.minY + this.bounds.maxY) / 2 }
    this.scale = Math.max(0.01, Math.min(this.width / Math.max(1, width), this.height / Math.max(1, height)) * 0.88)
    this.fitScale = this.scale
    this.zoom = 1
    this.pan = { x: 0, y: 0 }
    this.notifyView()
  }

  resetView() {
    this.fit()
    this.dirty = true
  }

  zoomBy(factor, point) {
    const before = point ? this.screenToWorld(point.x, point.y) : null
    this.scale = clamp(this.scale * factor, this.fitScale * 0.2, this.fitScale * 80)
    this.zoom = this.scale / this.fitScale
    if (before) {
      const after = this.worldToScreen(before.x, before.y)
      this.pan.x += (point.x - after.x)
      this.pan.y += (point.y - after.y)
    }
    this.notifyView()
    this.dirty = true
  }

  notifyView() {
    if (typeof this.options.onViewChange === 'function') this.options.onViewChange({ percent: Math.round(this.zoom * 100), scale: this.scale })
  }

  setOptions(options = {}) {
    let changed = false
    for (const key of ['showToolpath', 'showTarget', 'showCompare']) {
      if (options[key] !== undefined && options[key] !== this.options[key]) {
        this.options[key] = Boolean(options[key])
        changed = true
      }
    }
    if (changed) this.dirty = true
  }

  setProgress(value) {
    this.progress = clamp(Number(value) || 0, 0, 1)
    this.dirty = true
  }

  setActiveOp(order) {
    this.activeOp = order === null || order === undefined ? null : Number(order)
    this.dirty = true
  }

  setTheme(palette) {
    this.palette = palette || {}
    this.heatmap = this.buildHeatmap()
    this.dirty = true
  }

  setMeasureMode(enabled) {
    this.measureMode = Boolean(enabled)
    this.measure = []
    if (typeof this.options.onMeasure === 'function') this.options.onMeasure(null)
    this.dirty = true
  }

  clearMeasure() {
    this.measure = []
    if (typeof this.options.onMeasure === 'function') this.options.onMeasure(null)
    this.dirty = true
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect()
    const width = Math.max(1, rect.width || this.canvas.clientWidth)
    const height = Math.max(1, rect.height || this.canvas.clientHeight)
    this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    this.width = width
    this.height = height
    this.canvas.width = Math.round(width * this.dpr)
    this.canvas.height = Math.round(height * this.dpr)
    this.fit()
    this.dirty = true
  }

  render() {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.render)
    if (!this.dirty) return
    this.dirty = false
    const context = this.canvas.getContext('2d')
    if (!context) return
    context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    context.clearRect(0, 0, this.width, this.height)
    this.drawPaper(context)
    this.drawHeatmap(context)
    if (this.options.showToolpath) this.drawToolpath(context)
    this.drawContours(context)
    this.drawHoles(context)
    this.drawTarget(context)
    this.drawMeasure(context)
    this.drawHover(context)
    this.drawLegend(context)
    this.drawScaleBar(context)
    this.drawZoomBadge(context)
  }

  drawPaper(context) {
    const paper = this.palette.paper || '#ffffff'
    context.fillStyle = paper
    context.fillRect(0, 0, this.width, this.height)
    const grid = this.palette.grid || '#e4e9f1'
    const span = Math.max(this.bounds.maxX - this.bounds.minX, this.bounds.maxY - this.bounds.minY)
    const candidates = [0.5, 1, 2, 5, 10, 20, 50, 100, 200]
    let step = candidates[candidates.length - 1]
    for (const candidate of candidates) {
      if (candidate * this.scale >= 28) { step = candidate; break }
    }
    // 次网格：主格 1/5 细分，颜色更浅，接近坐标纸密度但不喧宾夺主。
    const minorStep = step / 5
    const startX = Math.floor(this.bounds.minX / step) * step
    const startY = Math.floor(this.bounds.minY / step) * step
    const drawGridLines = (lineStep, color, alpha, lineWidth) => {
      context.strokeStyle = color
      context.globalAlpha = alpha
      context.lineWidth = lineWidth
      context.beginPath()
      const startMinorX = Math.floor(this.bounds.minX / lineStep) * lineStep
      const startMinorY = Math.floor(this.bounds.minY / lineStep) * lineStep
      for (let x = startMinorX; x <= this.bounds.maxX; x += lineStep) {
        const top = this.worldToScreen(x, this.bounds.maxY)
        const bottom = this.worldToScreen(x, this.bounds.minY)
        context.moveTo(top.x, top.y)
        context.lineTo(bottom.x, bottom.y)
      }
      for (let y = startMinorY; y <= this.bounds.maxY; y += lineStep) {
        const left = this.worldToScreen(this.bounds.minX, y)
        const right = this.worldToScreen(this.bounds.maxX, y)
        context.moveTo(left.x, left.y)
        context.lineTo(right.x, right.y)
      }
      context.stroke()
    }
    if (minorStep * this.scale >= 7) {
      drawGridLines(minorStep, grid, this.palette.dark ? 0.18 : 0.28, 1)
    }
    drawGridLines(step, grid, this.palette.dark ? 0.4 : 0.55, 1)
    // 图框：外圈加粗细线，符合工程图习惯；坐标刻度沿图框边缘标注。
    const frameTopLeft = this.worldToScreen(this.bounds.minX, this.bounds.maxY)
    const frameBottomRight = this.worldToScreen(this.bounds.maxX, this.bounds.minY)
    const frameX = Math.max(10, Math.min(frameTopLeft.x, frameBottomRight.x))
    const frameY = Math.max(10, Math.min(frameTopLeft.y, frameBottomRight.y))
    const frameW = Math.min(this.width - 20, Math.abs(frameBottomRight.x - frameTopLeft.x))
    const frameH = Math.min(this.height - 20, Math.abs(frameBottomRight.y - frameTopLeft.y))
    if (frameW > 24 && frameH > 24) {
      context.save()
      context.strokeStyle = this.palette.muted || '#7d8ca0'
      context.globalAlpha = this.palette.dark ? 0.5 : 0.65
      context.lineWidth = 1.6
      context.strokeRect(frameX, frameY, frameW, frameH)
      // 刻度：沿图框每主格一个短线 + 坐标值，X 沿下边、Y 沿左边。
      context.lineWidth = 1
      context.font = '9.5px ' + (this.palette.font || 'system-ui, sans-serif')
      context.fillStyle = this.palette.muted || '#7d8ca0'
      context.globalAlpha = 0.85
      const tick = 4
      const decimals = step < 1 ? 1 : 0
      context.textAlign = 'center'
      for (let x = startX; x <= this.bounds.maxX; x += step) {
        const bottom = this.worldToScreen(x, this.bounds.minY)
        if (bottom.x < frameX + 2 || bottom.x > frameX + frameW - 2) continue
        context.beginPath()
        context.moveTo(bottom.x, frameY + frameH)
        context.lineTo(bottom.x, frameY + frameH + tick)
        context.stroke()
        context.fillText(x.toFixed(decimals), bottom.x, frameY + frameH + tick + 10)
      }
      context.textAlign = 'left'
      for (let y = startY; y <= this.bounds.maxY; y += step) {
        const left = this.worldToScreen(this.bounds.minX, y)
        if (left.y < frameY + 2 || left.y > frameY + frameH - 2) continue
        context.beginPath()
        context.moveTo(frameX - tick, left.y)
        context.lineTo(frameX, left.y)
        context.stroke()
        context.fillText(y.toFixed(decimals), frameX - tick - 4, left.y + 3)
      }
      context.restore()
    }
    context.globalAlpha = 1
  }

  drawHeatmap(context) {
    if (!this.heatmap || !this.options.showCompare) return
    const field = this.job.field
    if (!field) return
    const topLeft = this.worldToScreen(field.x0, field.y1)
    const bottomRight = this.worldToScreen(field.x1, field.y0)
    context.save()
    context.globalAlpha = 0.62
    context.imageSmoothingEnabled = true
    context.drawImage(this.heatmap, 0, 0, field.cols, field.rows, topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y)
    context.restore()
  }

  traceLoop(context, loop, close = true) {
    const count = Math.floor(loop.length / 2)
    if (count < 2) return
    context.beginPath()
    for (let index = 0; index < count; index += 1) {
      const point = this.worldToScreen(loop[index * 2], loop[index * 2 + 1])
      if (index === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    }
    if (close) context.closePath()
    context.stroke()
  }

  traceTarget(context) {
    const target = this.job.target
    for (const loop of target.outerLoops) this.traceLoop(context, loop)
    for (const loop of target.innerLoops) this.traceLoop(context, loop)
    for (const pocket of target.pockets) this.traceLoop(context, pocket.loop)
    for (const hole of target.holes) {
      const center = this.worldToScreen(hole.x, hole.y)
      context.beginPath()
      context.arc(center.x, center.y, Math.max(1, hole.r * this.scale), 0, TWO_PI)
      context.stroke()
    }
  }

  drawTarget(context) {
    if (!this.options.showTarget || !this.job.target) return
    const target = this.job.target
    if (target.kind !== '2d') return
    context.save()
    // 先用纸色描一遍宽底，避免目标线与成型轮廓/孔位线叠在一起看不清。
    context.strokeStyle = this.palette.paper || '#ffffff'
    context.lineWidth = 3.6
    context.setLineDash([])
    context.globalAlpha = 0.88
    this.traceTarget(context)
    context.strokeStyle = this.palette.target || '#2f6fed'
    context.lineWidth = 1.35
    context.setLineDash([5, 4])
    context.globalAlpha = 0.95
    this.traceTarget(context)
    // 目标轮廓中点标记：装配/检测时的定位基准提示。
    context.setLineDash([])
    context.fillStyle = this.palette.target || '#2f6fed'
    for (const loop of [...target.outerLoops, ...target.innerLoops]) {
      const count = Math.floor(loop.length / 2)
      if (count < 2) continue
      for (let index = 0; index < count; index += 1) {
        const nextIndex = (index + 1) % count
        const mx = (loop[index * 2] + loop[nextIndex * 2]) / 2
        const my = (loop[index * 2 + 1] + loop[nextIndex * 2 + 1]) / 2
        const screen = this.worldToScreen(mx, my)
        context.beginPath()
        context.arc(screen.x, screen.y, 1.6, 0, TWO_PI)
        context.fill()
      }
    }
    context.restore()
  }

  drawContours(context) {
    if (!this.job.contours || !this.job.contours.length) return
    context.save()
    context.strokeStyle = this.palette.dark ? '#57d8b5' : '#0b7a63'
    // 成型轮廓是主结果线：加粗到 2px 并先描纸色底，与目标虚线拉开层级。
    context.lineWidth = 2
    context.globalAlpha = 0.95
    context.strokeStyle = this.palette.paper || '#ffffff'
    context.lineWidth = 3.4
    context.globalAlpha = 0.75
    for (const contour of this.job.contours) this.traceLoop(context, contour.points, contour.closed)
    context.strokeStyle = this.palette.dark ? '#57d8b5' : '#0b7a63'
    context.lineWidth = 2
    context.globalAlpha = 0.95
    for (const contour of this.job.contours) this.traceLoop(context, contour.points, contour.closed)
    context.restore()
  }

  drawToolpath(context) {
    const segments = this.job.segments || []
    if (!segments.length) return
    const cutoff = this.progress * Math.max(1, this.job.pathLength || 1)
    context.save()
    context.lineWidth = 1
    for (const segment of segments) {
      const active = this.activeOp === null || segment.op === this.activeOp
      const done = segment.start <= cutoff
      context.globalAlpha = active ? (done ? 0.42 : 0.12) : 0.05
      context.strokeStyle = segment.rapid ? (this.palette.rapid || '#7d8c9d') : this.opColor(segment.op)
      context.setLineDash(segment.rapid ? [3, 3] : [])
      const a = this.worldToScreen(segment.x0, segment.y0)
      const b = this.worldToScreen(segment.x1, segment.y1)
      context.beginPath()
      context.moveTo(a.x, a.y)
      context.lineTo(b.x, b.y)
      context.stroke()
      // 切削段中点画走刀方向箭头：读图时能直接看出进给方向，快移不标。
      if (!segment.rapid && active && done && this.scale > 0.12) {
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        if (length < 14) continue
        const angle = Math.atan2(b.y - a.y, b.x - a.x)
        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2
        const size = Math.min(5, 3 + length / 40)
        context.save()
        context.setLineDash([])
        context.globalAlpha = Math.min(0.85, 0.42 + 0.2)
        context.strokeStyle = this.opColor(segment.op)
        context.lineWidth = 1.2
        context.beginPath()
        context.moveTo(midX - size * Math.cos(angle - 0.42), midY - size * Math.sin(angle - 0.42))
        context.lineTo(midX, midY)
        context.lineTo(midX - size * Math.cos(angle + 0.42), midY - size * Math.sin(angle + 0.42))
        context.stroke()
        context.restore()
      }
    }
    context.restore()
  }

  opColor(order) {
    const op = (this.job.ops || []).find((item) => item.order === order)
    return op ? op.color : '#5b8def'
  }

  drawHoles(context) {
    const holes = (this.job.compare && this.job.compare.holes) || []
    if (!holes.length) return
    context.save()
    context.font = '11px ' + (this.palette.font || 'system-ui, sans-serif')
    for (const hole of holes) {
      if (!Number.isFinite(hole.actualX) || !Number.isFinite(hole.actualY)) continue
      const point = this.worldToScreen(hole.actualX, hole.actualY)
      const color = hole.status === 'fail' ? (this.palette.overcut || '#cf574a') : hole.status === 'warn' ? (this.palette.residual || '#df9a3c') : (this.palette.dark ? '#39c6a3' : '#0f8f74')
      context.strokeStyle = color
      context.lineWidth = 1.2
      context.beginPath()
      context.arc(point.x, point.y, Math.max(2, (hole.actualDiameter / 2) * this.scale), 0, TWO_PI)
      context.stroke()
      // 孔中心十字线：工程图习惯，方便对孔位与对中读数。
      const cross = Math.max(4, Math.min(9, (hole.actualDiameter / 2) * this.scale + 3))
      context.save()
      context.globalAlpha = 0.55
      context.setLineDash([])
      context.beginPath()
      context.moveTo(point.x - cross, point.y)
      context.lineTo(point.x + cross, point.y)
      context.moveTo(point.x, point.y - cross)
      context.lineTo(point.x, point.y + cross)
      context.stroke()
      context.restore()
      if (hole.status !== 'ok' || this.visibleLabels) {
        context.fillStyle = color
        context.fillText(hole.id, point.x + 6, point.y - 6)
      }
    }
    context.restore()
  }

  drawMeasure(context) {
    if (!this.measure.length) return
    context.save()
    context.strokeStyle = this.palette.accent || '#2f6fed'
    context.fillStyle = this.palette.accent || '#2f6fed'
    context.lineWidth = 1.4
    for (const point of this.measure) {
      const screen = this.worldToScreen(point.x, point.y)
      context.beginPath()
      context.arc(screen.x, screen.y, 3, 0, TWO_PI)
      context.fill()
    }
    if (this.measure.length === 2) {
      const a = this.worldToScreen(this.measure[0].x, this.measure[0].y)
      const b = this.worldToScreen(this.measure[1].x, this.measure[1].y)
      context.beginPath()
      context.moveTo(a.x, a.y)
      context.lineTo(b.x, b.y)
      context.stroke()
      const distance = Math.hypot(this.measure[1].x - this.measure[0].x, this.measure[1].y - this.measure[0].y)
      this.drawChip(context, (a.x + b.x) / 2, (a.y + b.y) / 2 - 12, distance.toFixed(2) + ' mm')
    }
    context.restore()
  }

  drawHover(context) {
    if (!this.hover || !this.job.field) return
    const value = sampleField(this.job.field, this.hover.x, this.hover.y, 'height')
    const diff = sampleField(this.job.field, this.hover.x, this.hover.y, 'diff')
    if (!Number.isFinite(value)) return
    const screen = this.worldToScreen(this.hover.x, this.hover.y)
    context.save()
    context.strokeStyle = this.palette.muted || '#7d8ca0'
    context.globalAlpha = 0.7
    context.setLineDash([2, 3])
    context.beginPath()
    context.moveTo(screen.x - 9, screen.y)
    context.lineTo(screen.x + 9, screen.y)
    context.moveTo(screen.x, screen.y - 9)
    context.lineTo(screen.x, screen.y + 9)
    context.stroke()
    context.globalAlpha = 1
    const lines = [
      'X ' + this.hover.x.toFixed(2) + '  Y ' + this.hover.y.toFixed(2),
      'Z ' + value.toFixed(2) + ' mm',
      Number.isFinite(diff) ? '偏差 ' + (diff > 0 ? '+' : '') + diff.toFixed(3) + ' mm' : '偏差 —',
    ]
    this.drawChip(context, screen.x + 12, screen.y + 12, lines.join('\n'), 'left')
    context.restore()
  }

  drawChip(context, x, y, text, align = 'center') {
    const lines = String(text).split('\n')
    context.save()
    context.font = '11px ' + (this.palette.font || 'system-ui, sans-serif')
    let width = 0
    for (const line of lines) width = Math.max(width, context.measureText(line).width)
    const padding = 6
    const lineHeight = 14
    const height = lines.length * lineHeight + padding
    const left = align === 'left' ? x : x - width / 2 - padding
    const top = align === 'left' ? y : y - height
    context.fillStyle = this.palette.dark ? 'rgba(10,20,32,0.9)' : 'rgba(255,255,255,0.94)'
    context.strokeStyle = this.palette.grid || '#e4e9f1'
    context.lineWidth = 1
    context.beginPath()
    if (typeof context.roundRect === 'function') context.roundRect(left, top, width + padding * 2, height, 6)
    else context.rect(left, top, width + padding * 2, height)
    context.fill()
    context.stroke()
    context.fillStyle = this.palette.ink || '#0b1526'
    lines.forEach((line, index) => context.fillText(line, left + padding, top + padding + 9 + index * lineHeight))
    context.restore()
  }

  drawLegend(context) {
    if (!this.options.showCompare) return
    const tolerance = this.job.compare && Number.isFinite(this.job.compare.tolerance) ? this.job.compare.tolerance : 0.3
    const items = [
      { color: this.palette.residual || '#df9a3c', label: '残料 > ' + tolerance + ' mm' },
      { color: this.palette.overcut || '#cf574a', label: '过切 > ' + tolerance + ' mm' },
    ]
    context.save()
    context.font = '11px ' + (this.palette.font || 'system-ui, sans-serif')
    let y = this.height - 40
    for (const item of items) {
      context.fillStyle = item.color
      context.globalAlpha = 0.8
      context.fillRect(14, y - 8, 10, 10)
      context.globalAlpha = 1
      context.fillStyle = this.palette.ink || '#0b1526'
      context.fillText(item.label, 30, y + 1)
      y -= 17
    }
    context.restore()
  }

  drawScaleBar(context) {
    const worldLength = this.pickScaleLength()
    const pixels = worldLength * this.scale
    if (!(pixels > 4)) return
    const x = this.width - 24 - pixels
    const y = this.height - 38
    context.save()
    context.strokeStyle = this.palette.ink || '#0b1526'
    context.lineWidth = 1.2
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + pixels, y)
    context.moveTo(x, y - 4)
    context.lineTo(x, y + 4)
    context.moveTo(x + pixels, y - 4)
    context.lineTo(x + pixels, y + 4)
    context.stroke()
    context.fillStyle = this.palette.ink || '#0b1526'
    context.font = '10.5px ' + (this.palette.font || 'system-ui, sans-serif')
    context.textAlign = 'center'
    context.fillText(worldLength + ' mm', x + pixels / 2, y - 6)
    context.restore()
  }

  pickScaleLength() {
    const target = 110 / this.scale
    const candidates = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]
    let best = candidates[0]
    for (const candidate of candidates) {
      if (candidate <= target) best = candidate
    }
    return best
  }

  drawZoomBadge(context) {
    if (this.zoom < 1.02) return
    context.save()
    context.fillStyle = this.palette.dark ? 'rgba(10,20,32,0.8)' : 'rgba(255,255,255,0.9)'
    context.strokeStyle = this.palette.grid || '#e4e9f1'
    context.beginPath()
    const width = 52
    const height = 20
    const x = this.width - width - 14
    const y = 14
    if (typeof context.roundRect === 'function') context.roundRect(x, y, width, height, 5)
    else context.rect(x, y, width, height)
    context.fill()
    context.stroke()
    context.fillStyle = this.palette.muted || '#7d8ca0'
    context.font = '10.5px ' + (this.palette.font || 'system-ui, sans-serif')
    context.textAlign = 'center'
    context.fillText(Math.round(this.zoom * 100) + '%', x + width / 2, y + 14)
    context.restore()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    if (this.observer) this.observer.disconnect()
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerup', this.onPointerUp)
    this.canvas.removeEventListener('pointerleave', this.onLeave)
    this.canvas.removeEventListener('dblclick', this.onDoubleClick)
  }
}

export default CncViewer2D
